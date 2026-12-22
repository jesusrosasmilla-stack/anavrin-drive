package pe.anavrin.drive;

import android.annotation.SuppressLint;
import android.content.Context;
import android.location.Location;

import com.google.android.gms.location.CurrentLocationRequest;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

import java.util.Locale;

/** Busca la posición del teléfono y recuerda la última, para entregársela a la web. */
final class SenalGps {
    private static final long MAXIMO_MS = 60000;
    private static final long RECIENTE_MS = 120000;
    private static Location ultima;

    private SenalGps() { }

    /** Avisa al tener una posición reciente o al agotarse la búsqueda. Llamar desde el hilo principal. */
    @SuppressLint("MissingPermission") // Se comprueba antes con lista().
    static void buscar(Context c, Runnable alTerminar) {
        Context app = c.getApplicationContext();
        if (!ActivarUbicacionActivity.lista(app)) { alTerminar.run(); return; }
        FusedLocationProviderClient gps = LocationServices.getFusedLocationProviderClient(app);
        CurrentLocationRequest pedido = new CurrentLocationRequest.Builder()
                .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
                .setMaxUpdateAgeMillis(RECIENTE_MS)
                .setDurationMillis(MAXIMO_MS)
                .build();
        gps.getCurrentLocation(pedido, null).addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult() != null) ultima = t.getResult();
            alTerminar.run();
        });
    }

    static boolean hayReciente() {
        return ultima != null && System.currentTimeMillis() - ultima.getTime() < RECIENTE_MS;
    }

    /** "lat,lng,precisión,hora" o null si no hay una posición reciente. */
    static String paraLaWeb() {
        if (!hayReciente()) return null;
        return String.format(Locale.US, "%.6f,%.6f,%d,%d", ultima.getLatitude(), ultima.getLongitude(),
                Math.round(ultima.getAccuracy()), ultima.getTime());
    }
}
