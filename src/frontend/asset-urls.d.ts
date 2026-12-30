/** What Vite's own types say, for the worker that can't take them: they bring the DOM's. */
declare module "*?url" {
    const url: string;
    export default url;
}
