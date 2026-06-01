declare global {
  namespace jest {
    interface Matchers<R> {
      toHavePathname(expected: string): R;
      toHavePathnameWithParams(expected: string): R;
      toHaveSegments(expected: string[]): R;
      toHaveSearchParams(expected: Record<string, string | string[]>): R;
      toHaveRouterState(expected: unknown): R;
    }
  }
}

export {};
