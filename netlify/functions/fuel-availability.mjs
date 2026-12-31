import { getDatabase } from '@netlify/database';
import { fuelRequest } from '../../site/server/fuel-request.mjs';

export const config = {
  rateLimit: { windowLimit: 4, windowSize: 180, aggregateBy: ['ip', 'domain'] },
};

export default function availability(request, context) {
  return fuelRequest(request, context, () => getDatabase().pool, process.env.EFITRIX_GOOGLE_WEB);
}
