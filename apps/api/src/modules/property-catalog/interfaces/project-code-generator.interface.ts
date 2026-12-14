export const PROJECT_CODE_GENERATOR = Symbol("PROJECT_CODE_GENERATOR");
export interface ProjectCodeGeneratorPort {
  next(): string;
}
