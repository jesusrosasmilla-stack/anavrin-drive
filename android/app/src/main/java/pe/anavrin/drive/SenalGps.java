package pe.anavrin.drive;

import android.annotation.SuppressLint;
import android.content.Context;

import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

/**
 * Enciende el GPS por adelantado y espera la primera señal. El servicio que le pasa la ubicación a la web
 * se rinde al instante si Android aún no tiene ninguna posición (GPS recién encendido o bajo techo);
 * con esta búsqueda la posición queda guardada y la web la recibe en su siguiente intento.
 */
final class SenalGps {
    private static final long MAXIMO_MS = 60000;

    private SenalGps() { }

    @SuppressLint("MissingPermission") // Se comprueba antes con lista().
    static void buscar(Context c, Runnable alTerminar) {
        Context app = c.getApplicationContext();
        if (!ActivarUbicacionActivity.lista(app)) { if (alTerminar != null) alTerminar.run(); return; }
        CurrentLocationRequest pedido = new CurrentLocationRequest.Builder()
                .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
                .setDurationMillis(MAXIMO_MS)
                .build();
        LocationServices.getFusedLocationProviderClient(app).getCurrentLocation(pedido, null)
                .addOnCompleteListener(t -> { if (alTerminar != null) alTerminar.run(); });
    }
}
