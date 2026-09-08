#!/usr/bin/env python3
"""
design-md.py - CLI tool for VoltAgent/awesome-design-md

Allows searching, listing, previewing, and fetching DESIGN.md specifications
directly from https://github.com/voltagent/awesome-design-md into your project.
"""

import argparse
import json
import os
import sys
import urllib.request
import urllib.error

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
RESOURCES_DIR = os.path.join(os.path.dirname(SCRIPT_DIR), "resources")
BRANDS_JSON = os.path.join(RESOURCES_DIR, "brands.json")
BASE_RAW_URL = "https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main/design-md/{slug}/DESIGN.md"

def load_brands():
    if os.path.exists(BRANDS_JSON):
        try:
            with open(BRANDS_JSON, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []

def cmd_list(args):
    brands = load_brands()
    category_filter = args.category.lower() if args.category else None
    
    categories = {}
    for b in brands:
        cat = b.get("category", "Other")
        if category_filter and category_filter not in cat.lower():
            continue
        categories.setdefault(cat, []).append(b)

    if not categories:
        print(f"No brands found matching category filter: '{args.category}'")
        return

    print("=" * 70)
    print("Awesome DESIGN.md - Curated Brand Design Systems")
    print("Source: https://github.com/voltagent/awesome-design-md")
    print("=" * 70)

    for cat, items in categories.items():
        print(f"\n📁 {cat} ({len(items)})")
        print("-" * 50)
        for item in items:
            slug = item["slug"]
            name = item["name"]
            desc = item.get("description", "")
            print(f"  • {name:<20} [slug: {slug}]")
            if desc:
                print(f"    {desc}")
    print("\n" + "=" * 70)
    print(f"Total: {sum(len(v) for v in categories.values())} brands listed.")
    print("To inspect: ./scripts/design-md.sh info <slug>")
    print("To install: ./scripts/design-md.sh fetch <slug> [--dest ./DESIGN.md]")
    print("=" * 70)

def cmd_search(args):
    query = args.query.lower()
    brands = load_brands()
    matches = []

    for b in brands:
        if (query in b.get("name", "").lower() or 
            query in b.get("slug", "").lower() or 
            query in b.get("description", "").lower() or 
            query in b.get("category", "").lower()):
            matches.append(b)

    if not matches:
        print(f"No design systems found matching '{args.query}'.")
        return

    print(f"Found {len(matches)} design system(s) matching '{args.query}':\n")
    for m in matches:
        print(f"• {m['name']} ({m.get('category', '')})")
        print(f"  Slug: {m['slug']}")
        print(f"  Info: {m.get('description', '')}")
        print(f"  Command: ./scripts/design-md.sh fetch {m['slug']}\n")

def cmd_info(args):
    slug = args.slug.lower()
    brands = load_brands()
    found = next((b for b in brands if b.get("slug", "").lower() == slug or b.get("name", "").lower() == slug), None)
    
    raw_url = BASE_RAW_URL.format(slug=found["slug"] if found else slug)
    
    print("=" * 60)
    if found:
        print(f"Brand:       {found['name']}")
        print(f"Slug:        {found['slug']}")
        print(f"Category:    {found.get('category', 'Unknown')}")
        print(f"Description: {found.get('description', 'N/A')}")
    else:
        print(f"Slug:        {slug} (Custom/Unlisted)")
    print(f"Raw URL:     {raw_url}")
    print("=" * 60)

    if args.preview:
        print("\nFetching design system preview from GitHub...")
        try:
            req = urllib.request.Request(raw_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=10) as res:
                content = res.read().decode("utf-8")
                lines = content.splitlines()
                preview_lines = lines[:45]
                print("\n" + "-" * 60)
                print("\n".join(preview_lines))
                if len(lines) > 45:
                    print(f"\n... [{len(lines) - 45} more lines in full DESIGN.md] ...")
                print("-" * 60)
        except Exception as e:
            print(f"Error fetching preview: {e}")

def cmd_fetch(args):
    slug = args.slug.lower()
    dest = os.path.abspath(args.dest) if args.dest else os.path.abspath("DESIGN.md")
    
    brands = load_brands()
    found = next((b for b in brands if b.get("slug", "").lower() == slug or b.get("name", "").lower() == slug), None)
    resolved_slug = found["slug"] if found else slug
    raw_url = BASE_RAW_URL.format(slug=resolved_slug)

    if os.path.exists(dest) and not args.force:
        print(f"Warning: Destination file '{dest}' already exists.")
        choice = input("Overwrite? (y/N): ").strip().lower() if sys.stdin.isatty() else "no"
        if choice not in ("y", "yes"):
            print("Aborted without overwriting.")
            sys.exit(1)

    print(f"Downloading DESIGN.md for '{resolved_slug}'...")
    print(f"Source: {raw_url}")
    print(f"Target: {dest}")

    try:
        req = urllib.request.Request(raw_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as res:
            content = res.read().decode("utf-8")
            
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "w", encoding="utf-8") as f:
            f.write(content)
            
        print(f"\nSuccessfully installed DESIGN.md ({len(content)} bytes) to:")
        print(f"-> {dest}")
        print("\nNext steps:")
        print("1. Inspect the design system guidelines in DESIGN.md")
        print("2. Ask your AI coding agent:")
        print(f"   \"Build me a page/component using the {resolved_slug} design system in DESIGN.md\"")
        print("3. Validate tokens: npx @google/design.md lint DESIGN.md")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            print(f"Error: Brand slug '{resolved_slug}' not found in voltagent/awesome-design-md repository.")
            print("Run './scripts/design-md.sh search <name>' to find valid slugs.")
        else:
            print(f"HTTP Error {e.code}: {e.reason}")
        sys.exit(1)
    except Exception as e:
        print(f"Failed to fetch DESIGN.md: {e}")
        sys.exit(1)

def cmd_validate(args):
    target = args.target if args.target else "DESIGN.md"
    if not os.path.exists(target):
        print(f"Error: File '{target}' does not exist.")
        sys.exit(1)

    print(f"Validating '{target}'...")
    try:
        with open(target, "r", encoding="utf-8") as f:
            content = f.read()

        if not content.startswith("---"):
            print("Warning: File does not start with YAML frontmatter '---'.")
        else:
            parts = content.split("---", 2)
            if len(parts) >= 3:
                print(" Frontmatter delimiters (---) found.")
            else:
                print("Warning: Frontmatter closing delimiter not found.")

        keywords = ["colors:", "typography:"]
        for kw in keywords:
            if kw in content:
                print(f" Required section '{kw[:-1]}' present.")
            else:
                print(f" Warning: Section '{kw[:-1]}' not found in file.")

        print("\nRunning official validator (npx @google/design.md lint) if available:")
        import subprocess
        res = subprocess.run(["npx", "--yes", "@google/design.md", "lint", target])
        sys.exit(res.returncode)
    except FileNotFoundError:
        print("npx is not available on this system. Basic syntax checks passed.")
    except Exception as e:
        print(f"Validation notice: {e}")

def main():
    parser = argparse.ArgumentParser(description="VoltAgent Awesome DESIGN.md CLI Helper")
    subparsers = parser.add_subparsers(dest="command", required=True)

    # list
    p_list = subparsers.add_parser("list", help="List all available brand design systems")
    p_list.add_argument("-c", "--category", help="Filter by category name")
    p_list.set_defaults(func=cmd_list)

    # search
    p_search = subparsers.add_parser("search", help="Search brands by keyword")
    p_search.add_argument("query", help="Search keyword or brand name")
    p_search.set_defaults(func=cmd_search)

    # info
    p_info = subparsers.add_parser("info", help="Display details about a brand")
    p_info.add_argument("slug", help="Brand slug (e.g. stripe, vercel, linear.app)")
    p_info.add_argument("-p", "--preview", action="store_true", help="Fetch and show preview of the design tokens")
    p_info.set_defaults(func=cmd_info)

    # fetch
    p_fetch = subparsers.add_parser("fetch", help="Download a brand's DESIGN.md into your project")
    p_fetch.add_argument("slug", help="Brand slug (e.g. stripe, vercel, linear.app, apple)")
    p_fetch.add_argument("-o", "--dest", default="DESIGN.md", help="Target path for DESIGN.md (default: ./DESIGN.md)")
    p_fetch.add_argument("-f", "--force", action="store_true", help="Force overwrite existing file")
    p_fetch.set_defaults(func=cmd_fetch)

    # validate
    p_validate = subparsers.add_parser("validate", help="Validate a DESIGN.md file")
    p_validate.add_argument("target", nargs="?", default="DESIGN.md", help="Path to DESIGN.md")
    p_validate.set_defaults(func=cmd_validate)

    args = parser.parse_args()
    args.func(args)

if __name__ == "__main__":
    main()
