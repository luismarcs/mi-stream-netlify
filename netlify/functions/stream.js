exports.handler = async (event, context) => {
  // Lee la URL base desde la configuración de Netlify
  const baseUrl = process.env.STREAM_URL;
  if (!baseUrl) {
    return {
      statusCode: 500,
      body: 'Error: La URL del stream no está configurada en las variables de entorno de Netlify.'
    };
  }

  // Obtiene la parte del archivo que se necesita (ej: index.m3u8)
  const streamPath = event.path.replace('/stream/', '');
  const targetUrl = baseUrl + streamPath;

  try {
    const response = await fetch(targetUrl);
    if (!response.ok) {
      return { statusCode: response.status, body: response.statusText };
    }

    // Netlify necesita los datos en un formato específico (Buffer y Base64)
    const bodyArrayBuffer = await response.arrayBuffer();
    const bodyBuffer = Buffer.from(bodyArrayBuffer);

    // Define las cabeceras de caché para la velocidad
    const isPlaylist = streamPath.endsWith('.m3u8');
    let cacheControlHeader = 'public, s-maxage=600, stale-while-revalidate=600'; // 10 mins for segments
    if (isPlaylist) {
      cacheControlHeader = 'public, s-maxage=3, stale-while-revalidate=3'; // 3 seconds for playlist
    }

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': cacheControlHeader,
        'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      },
      body: bodyBuffer.toString('base64'),
      isBase64Encoded: true,
    };

  } catch (error) {
    console.error(error);
    return { statusCode: 500, body: 'Error en el servidor proxy.' };
  }
};
