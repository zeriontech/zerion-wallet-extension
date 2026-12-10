export const productionVersion = process.env.VERSION || '0.0.0';
export const version = process.env.NODE_ENV === 'production' ? productionVersion : `${productionVersion}-dev`;
