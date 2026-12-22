export const MAX_WORKERS = 4;
export const TEMPLATE_DB = "prisma/test.db";
export const workerDb = (worker: number | string) => `prisma/test-${worker}.db`;
