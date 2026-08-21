declare function describe(name: string | Function | number, fn: () => void): void
declare function it(name: string, fn: () => void | Promise<void>): void
declare function beforeEach(fn: () => void | Promise<void>): void
declare function afterEach(fn: () => void | Promise<void>): void
declare function beforeAll(fn: () => void | Promise<void>): void
declare function afterAll(fn: () => void | Promise<void>): void

interface Expectation {
  toBe(expected: any): void
  toEqual(expected: any): void
  toBeTruthy(): void
  toBeFalsy(): void
  toBeNull(): void
  toContain(expected: any): void
  toContainEqual(expected: any): void
  toThrow(expected?: any): void
  toThrowError(expected?: any): void
  toMatch(expected: string | RegExp): void
  toMatchObject(expected: any): void
  toMatchSnapshot(expected?: any): void
  toHaveBeenCalled(): void
  toHaveBeenCalledTimes(expected: number): void
  toHaveBeenCalledWith(...expected: any[]): void
  toBeGreaterThan(expected: number): void
  toBeGreaterThanOrEqual(expected: number): void
  toBeLessThan(expected: number): void
  toBeLessThanOrEqual(expected: number): void
  toBeDefined(): void
  toBeUndefined(): void
  toBeInstanceOf(expected: any): void
  toHaveLength(expected: number): void
  toHaveProperty(expected: string, value?: any): void
  toStrictEqual(expected: any): void
  toBeCloseTo(expected: number, precision?: number): void
  resolves: any
  rejects: any
  not: Expectation
}

interface ExpectFunction {
  <T>(actual: T): Expectation
  objectContaining(expected: any): any
  arrayContaining(expected: any): any
  stringContaining(expected: string): any
  stringMatching(expected: string | RegExp): any
  any(expected: any): any
  anything(): any
  not: {
    toBe(expected: any): void
    toEqual(expected: any): void
    toContain(expected: any): void
  }
}

interface DescribeFunction {
  (name: string, fn: () => void): void
  each: any
  skip: any
  only: any
}

interface ItFunction {
  (name: string, fn: () => void | Promise<void>): void
  each: any
  skip: any
  only: any
}

declare const expect: ExpectFunction
declare const describe: DescribeFunction
declare const it: ItFunction
declare const test: ItFunction

declare namespace jest {
  export function fn<T = any, Y = any>(implementation?: (...args: Y[]) => T): Mock<T, Y>
  export function mock(moduleName: string, factory?: any, options?: any): any
  export function unmock(moduleName: string): any
  export function clearAllMocks(): any
  export function resetAllMocks(): any
  export function restoreAllMocks(): any
  export function useFakeTimers(): any
  export function useRealTimers(): any
  export function setTimeout(timeout: number): any
  export interface Mock<T = any, Y = any> {
    (...args: any[]): T
    mock: {
      calls: any[][]
      instances: any[]
      invocationCallOrder: number[]
      results: any[]
    }
    mockClear(): this
    mockReset(): this
    mockRestore(): this
    mockImplementation(fn: (...args: any[]) => T): this
    mockImplementationOnce(fn: (...args: any[]) => T): this
    mockReturnValue(value: T): this
    mockReturnValueOnce(value: T): this
    mockResolvedValue(value: Awaited<T>): this
    mockResolvedValueOnce(value: Awaited<T>): this
    mockRejectedValue(value: any): this
    mockRejectedValueOnce(value: any): this
  }
}
