// Dynamic native configuration keeps provider keys out of committed source files.
module.exports = ({ config }) => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  return {
    ...config,
    android: {
      ...config.android,
      ...(googleMapsApiKey ? {
        config: { ...config.android?.config, googleMaps: { apiKey: googleMapsApiKey } },
      } : {}),
    },
    extra: { ...config.extra, androidMapsConfigured: Boolean(googleMapsApiKey) },
  };
};
