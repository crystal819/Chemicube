declare module 'cubejs' {
  class Cube {
    constructor();
    static initSolver(): void;
    static fromString(str: string): Cube;
    static random(): Cube;
    asString(): string;
    move(alg: string): this;
    solve(maxDepth?: number): string;
    isSolved(): boolean;
    static inverse(alg: string): string;
  }
  export default Cube;
}
