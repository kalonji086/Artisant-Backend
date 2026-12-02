import { Request, Response } from 'express';
import { logger } from '../lib/logger';

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stringField = (record: JsonRecord, field: string): string | undefined =>
  typeof record[field] === 'string' ? record[field] as string : undefined;

const ALLOWED_LAYERS = new Set(['city', 'locality', 'house', 'street']);

export async function searchPlaces(req: Request, res: Response) {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const rawLayers = Array.isArray(req.query.layer) ? req.query.layer : [req.query.layer];
  const layers = rawLayers.filter((layer): layer is string => typeof layer === 'string');

  if (query.length < 2 || query.length > 120 || /[\u0000-\u001f\u007f]/.test(query)) {
    return res.status(400).json({ error: 'Saisissez un lieu de 2 à 120 caractères.' });
  }
  if (
    layers.length < 1
    || layers.length > 2
    || layers.length !== rawLayers.length
    || layers.some((layer) => !ALLOWED_LAYERS.has(layer))
  ) {
    return res.status(400).json({ error: 'Type de lieu invalide.' });
  }

  const params = new URLSearchParams({ q: query, limit: '5', lang: 'fr' });
  layers.forEach((layer) => params.append('layer', layer));

  try {
    const response = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      logger.warn('Le service de recherche de lieux a répondu avec une erreur', {
        status: response.status,
      });
      return res.status(502).json({ error: 'Suggestions de lieux temporairement indisponibles.' });
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.features)) {
      logger.warn('Réponse invalide du service de recherche de lieux');
      return res.status(502).json({ error: 'Suggestions de lieux temporairement indisponibles.' });
    }

    const features = payload.features.flatMap((feature) => {
      if (!isRecord(feature) || !isRecord(feature.properties)) return [];
      const properties = feature.properties;
      const name = stringField(properties, 'name');
      if (!name) return [];

      return [{
        properties: {
          name,
          ...(stringField(properties, 'city') ? { city: stringField(properties, 'city') } : {}),
          ...(stringField(properties, 'street') ? { street: stringField(properties, 'street') } : {}),
          ...(stringField(properties, 'housenumber') ? { housenumber: stringField(properties, 'housenumber') } : {}),
          ...(stringField(properties, 'country') ? { country: stringField(properties, 'country') } : {}),
          ...(stringField(properties, 'countrycode') ? { countrycode: stringField(properties, 'countrycode') } : {}),
          ...(stringField(properties, 'state') ? { state: stringField(properties, 'state') } : {}),
        },
      }];
    });

    return res.json({ features });
  } catch (error) {
    logger.warn('Recherche de lieux impossible', {
      error: error instanceof Error ? error.name : 'UnknownError',
    });
    return res.status(502).json({ error: 'Suggestions de lieux temporairement indisponibles.' });
  }
}
