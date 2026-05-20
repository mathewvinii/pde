import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { origin, destination, waypoints = [], departureTime = 'now' } = await req.json();

    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) return Response.json({ error: 'API key not configured' }, { status: 500 });

    // Montar URL da Directions API com tráfego
    const waypointsStr = waypoints.length > 0
      ? `&waypoints=optimize:true|${waypoints.map(w => `${w.lat},${w.lng}`).join('|')}`
      : '';

    const deptTime = departureTime === 'now' ? Math.floor(Date.now() / 1000) : departureTime;

    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}${waypointsStr}&departure_time=${deptTime}&traffic_model=best_guess&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      return Response.json({ error: data.status, message: data.error_message }, { status: 400 });
    }

    // Extrair informações relevantes
    const route = data.routes[0];
    const legs = route.legs;

    const result = {
      waypointOrder: route.waypoint_order || [],
      legs: legs.map(leg => ({
        startAddress: leg.start_address,
        endAddress: leg.end_address,
        distance: leg.distance,
        duration: leg.duration,
        durationInTraffic: leg.duration_in_traffic,
      })),
      totalDistance: legs.reduce((sum, l) => sum + l.distance.value, 0),
      totalDuration: legs.reduce((sum, l) => sum + l.duration.value, 0),
      totalDurationInTraffic: legs.reduce((sum, l) => sum + (l.duration_in_traffic?.value || l.duration.value), 0),
      overviewPolyline: route.overview_polyline?.points,
      bounds: route.bounds,
    };

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});