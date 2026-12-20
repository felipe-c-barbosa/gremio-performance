/**
 * O parser do RSS vive em `src/lib/substackRss.ts` para ser usado tanto pelo
 * build do Next (fetch em build time) quanto pelos scripts. Este módulo só
 * re-exporta para manter os imports existentes dos scripts e testes.
 */
export * from "../../src/lib/substackRss";
