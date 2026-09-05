import { BACKEND } from '~/lib/rayu/endpoints';
import { backendFetch } from '~/lib/rayu/backendClient';
import { toast } from 'react-toastify';
import { useStore } from '@nanostores/react';
import { netlifyConnection } from '~/lib/stores/netlify';
import { workbenchStore } from '~/lib/stores/workbench';
import { webcontainer } from '~/lib/webcontainer';
import { path } from '~/utils/path';
import { useState } from 'react';
import type { ActionCallbackData } from '~/lib/runtime/message-parser';
import { chatId } from '~/lib/persistence/useChatHistory';
import { formatBuildFailureOutput } from './deployUtils';
import {
  getDeployTargetId,
  setDeployTargetId,
  setDeployUrl,
  setLatestDeployId,
  type NetlifyDeployResponse,
} from './deployTargets';

export function useNetlifyDeploy() {
  const [isDeploying, setIsDeploying] = useState(false);
  const netlifyConn = useStore(netlifyConnection);
  const currentChatId = useStore(chatId);

  const handleNetlifyDeploy = async () => {
    if (!netlifyConn.user || !netlifyConn.token) {
      toast.error('Please connect to Netlify first in the settings tab!');
      return false;
    }

    if (!currentChatId) {
      toast.error('No active chat found');
      return false;
    }

    try {
      setIsDeploying(true);

      const artifact = workbenchStore.firstArtifact;

      if (!artifact) {
        throw new Error('No active project found');
      }

      // Create a deployment artifact for visual feedback
      const deploymentId = `deploy-artifact`;
      workbenchStore.addArtifact({
        id: deploymentId,
        messageId: deploymentId,
        title: 'Netlify Deployment',
        type: 'standalone',
      });

      const deployArtifact = workbenchStore.artifacts.get()[deploymentId];

      // Notify that build is starting
      deployArtifact.runner.handleDeployAction('building', 'running', { source: 'netlify' });

      // Set up build action
      const actionId = 'build-' + Date.now();
      const actionData: ActionCallbackData = {
        messageId: 'netlify build',
        artifactId: artifact.id,
        actionId,
        action: {
          type: 'build' as const,
          content: 'npm run build',
        },
      };

      // Add the action first
      artifact.runner.addAction(actionData);

      // Then run it
      await artifact.runner.runAction(actionData);

      const buildOutput = artifact.runner.buildOutput;

      if (!buildOutput || buildOutput.exitCode !== 0) {
        // Notify that build failed
        deployArtifact.runner.handleDeployAction('building', 'failed', {
          error: formatBuildFailureOutput(buildOutput?.output),
          source: 'netlify',
        });
        throw new Error('Build failed');
      }

      // Notify that build succeeded and deployment is starting
      deployArtifact.runner.handleDeployAction('deploying', 'running', { source: 'netlify' });

      // Get the build files
      const container = await webcontainer;

      // Remove /home/project from buildPath if it exists
      const buildPath = buildOutput.path.replace('/home/project', '');

      console.log('Original buildPath', buildPath);

      // Check if the build path exists
      let finalBuildPath = buildPath;

      // List of common output directories to check if the specified build path doesn't exist
      const commonOutputDirs = [buildPath, '/dist', '/build', '/out', '/output', '/.next', '/public'];

      // Verify the build path exists, or try to find an alternative
      let buildPathExists = false;

      for (const dir of commonOutputDirs) {
        try {
          await container.fs.readdir(dir);
          finalBuildPath = dir;
          buildPathExists = true;
          console.log(`Using build directory: ${finalBuildPath}`);
          break;
        } catch (error) {
          // Directory doesn't exist, try the next one
          console.log(`Directory ${dir} doesn't exist, trying next option. ${error}`);
          continue;
        }
      }

      if (!buildPathExists) {
        throw new Error('Could not find build output directory. Please check your build configuration.');
      }

      async function getAllFiles(dirPath: string): Promise<Record<string, string>> {
        const files: Record<string, string> = {};
        const entries = await container.fs.readdir(dirPath, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dirPath, entry.name);

          if (entry.isFile()) {
            const content = await container.fs.readFile(fullPath, 'utf-8');

            // Remove build path prefix from the path
            const deployPath = fullPath.replace(finalBuildPath, '');
            files[deployPath] = content;
          } else if (entry.isDirectory()) {
            const subFiles = await getAllFiles(fullPath);
            Object.assign(files, subFiles);
          }
        }

        return files;
      }

      const fileContents = await getAllFiles(finalBuildPath);

      // Use chatId instead of artifact.id
      const existingSiteId = getDeployTargetId('netlify', currentChatId);

      const response = await backendFetch(BACKEND.netlifyDeploy, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        /*
         * NO `token` FIELD.
         *
         * The backend validates with `forbidNonWhitelisted: true`, and its
         * NetlifyDeployDto has no `token`, so including one made every deploy fail with
         * a 400 before a single file was uploaded. It was never needed either: the
         * backend authenticates upstream with the user's own encrypted connection
         * credential (StudioUpstreamService.call -> connections.requireToken), which is
         * the whole reason the deploy was moved server-side.
         */
        body: JSON.stringify({
          siteId: existingSiteId || undefined,
          files: fileContents,
          chatId: currentChatId,
        }),
      });

      const data = (await response.json()) as NetlifyDeployResponse;

      /*
       * The backend returns a FLAT `{ siteId, deployId, url }`. The ported bolt.diy code
       * checked `data.site` and `data.deploy` — its own Remix route's shape — so this
       * guard was true on every successful deploy and reported "Invalid deployment
       * response" for a deploy that had actually worked.
       */
      if (!response.ok || !data.siteId || !data.deployId) {
        console.error('Invalid deploy response:', data);

        // Notify that deployment failed
        deployArtifact.runner.handleDeployAction('deploying', 'failed', {
          error: data.error || 'Invalid deployment response',
          source: 'netlify',
        });
        throw new Error(data.error || 'Invalid deployment response');
      }

      // Remember both ids before polling, so a page reload mid-deploy can still resolve
      // the site rather than losing track of it.
      setDeployTargetId('netlify', currentChatId, data.siteId);
      setLatestDeployId('netlify', currentChatId, data.deployId);

      const maxAttempts = 20; // 2 minutes timeout
      let attempts = 0;
      let deploymentStatus: { state?: string; ssl_url?: string; url?: string; error_message?: string } | undefined;

      while (attempts < maxAttempts) {
        try {
          /*
           * Polled through the backend rather than api.netlify.com directly.
           *
           * The direct call needed the user's Netlify token in the browser, which is
           * exactly what moving deploys server-side removed — and it addressed the
           * deploy as `/sites/${data.site.id}/deploys/${data.deploy.id}` from fields
           * that do not exist in the response, so it could only ever 404.
           */
          const statusResponse = await backendFetch(BACKEND.deploymentStatus, { method: 'GET' }, {
            id: data.deployId,
            provider: 'netlify',
          });

          deploymentStatus = (await statusResponse.json()) as typeof deploymentStatus;

          if (deploymentStatus?.state === 'ready' || deploymentStatus?.state === 'uploaded') {
            break;
          }

          if (deploymentStatus?.state === 'error') {
            // Notify that deployment failed
            deployArtifact.runner.handleDeployAction('deploying', 'failed', {
              error: 'Deployment failed: ' + (deploymentStatus.error_message || 'Unknown error'),
              source: 'netlify',
            });
            throw new Error('Deployment failed: ' + (deploymentStatus.error_message || 'Unknown error'));
          }

          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          console.error('Status check error:', error);
          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }

      if (attempts >= maxAttempts) {
        // Notify that deployment timed out
        deployArtifact.runner.handleDeployAction('deploying', 'failed', {
          error: 'Deployment timed out',
          source: 'netlify',
        });
        throw new Error('Deployment timed out');
      }

      /*
       * Prefer the polled URL, fall back to the one the deploy call already returned.
       * Netlify reports `ssl_url` only once the certificate is issued, so a fresh site
       * can legitimately reach 'ready' with only the plain `url` set.
       */
      const deployedUrl = deploymentStatus?.ssl_url || deploymentStatus?.url || data.url;

      if (deployedUrl) {
        setDeployUrl('netlify', currentChatId, deployedUrl);
      }

      // Notify that deployment completed successfully
      deployArtifact.runner.handleDeployAction('complete', 'complete', {
        url: deployedUrl ?? undefined,
        source: 'netlify',
      });

      // Show success toast notification
      toast.success(`🚀 Netlify deployment completed successfully!`);

      return true;
    } catch (error) {
      console.error('Deploy error:', error);
      toast.error(error instanceof Error ? error.message : 'Deployment failed');

      return false;
    } finally {
      setIsDeploying(false);
    }
  };

  return {
    isDeploying,
    handleNetlifyDeploy,
    isConnected: !!netlifyConn.user,
  };
}
