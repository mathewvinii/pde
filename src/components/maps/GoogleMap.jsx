// Singleton para carregamento do script do Google Maps
let googleMapsPromise = null;

export function loadGoogleMapsApi(apiKey) {
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve(window.google.maps);
      return;
    }

    const callbackName = '__googleMapsCallback__';
    window[callbackName] = () => {
      resolve(window.google.maps);
      delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=${callbackName}&libraries=geometry,marker`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error('Falha ao carregar Google Maps API'));
    };
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export default { loadGoogleMapsApi };