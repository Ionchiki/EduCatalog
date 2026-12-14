import { db } from '../db.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function assertCatalogOwner(catalogId, userId) {
  const catalog = await db('catalogs').where({ id: catalogId }).first();
  if (!catalog) throw new HttpError(404, 'Catalog not found');
  if (catalog.user_id !== userId) throw new HttpError(403, 'Access denied');
  return catalog;
}