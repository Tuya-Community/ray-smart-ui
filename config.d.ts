export interface SmartUIBuildOptions {
  /** mixed retains both renderer implementations; webview excludes the Lynx graph. */
  renderer?: 'mixed' | 'webview';
  /**
   * all registers both implementations on every page (default). page keeps only the
   * implementation matching each page's own `renderer` config; applies to mixed builds.
   */
  registration?: 'all' | 'page';
}
export declare function withSmartUI<T extends object>(config: T, options?: SmartUIBuildOptions): T;

export interface SmartUIHostCheckOptions {
  /** page additionally rejects Smart UI components registered for the other renderer. */
  registration?: 'all' | 'page';
}
export declare function checkSmartUIHosts(dist: string, options?: SmartUIHostCheckOptions): number;
