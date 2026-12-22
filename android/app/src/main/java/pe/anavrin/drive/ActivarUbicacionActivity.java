package pe.anavrin.drive;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.IntentSender;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.widget.Toast;

import com.google.android.gms.common.api.ResolvableApiException;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.LocationSettingsRequest;
import com.google.android.gms.location.Priority;

/**
 * Ventana transparente que muestra los avisos de Android: primero el permiso de ubicación
 * y luego "Activar la ubicación" (enciende el GPS con un toque, sin ir a Ajustes).
 * La abre InicioActivity al entrar y también el botón "Activar ubicación" de la web
 * (anavrindrive://ubicacion).
 */
public class ActivarUbicacionActivity extends Activity {
    private static final int PERMISO = 1;
    private static final int ENCENDER = 2;
    private static final String PEDIDO = "pedido";
    private static final long ESPERA_SENAL_MS = 20000;
    private long pedidoEn;

    /** Hay permiso (preciso o aproximado) y la ubicación del teléfono está encendida. */
    static boolean lista(Context c) {
        return conPermiso(c) && encendida(c);
    }

    private static boolean conPermiso(Context c) {
        return c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private static boolean encendida(Context c) {
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) return true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) return lm.isLocationEnabled();
        return lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
    }

    /** true si la abrió el botón de la web; false si es el aviso automático al entrar. */
    private boolean desdeBoton() {
        return getIntent().getData() != null;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Al recrearse (por ejemplo al girar), el aviso ya abierto responde solo.
        if (savedInstanceState != null) { pedidoEn = savedInstanceState.getLong(PEDIDO); return; }
        if (conPermiso(this)) { encender(); return; }
        pedidoEn = SystemClock.elapsedRealtime();
        requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, PERMISO);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putLong(PEDIDO, pedidoEn);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode != PERMISO) return;
        if (conPermiso(this)) { encender(); return; }
        // Tras dos rechazos Android ya no muestra el aviso y responde al instante:
        // si la persona tocó el botón, la llevamos a los permisos de la app.
        boolean sinAviso = SystemClock.elapsedRealtime() - pedidoEn < 500;
        if (desdeBoton() && sinAviso) {
            abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
        }
        finish();
    }

    private void encender() {
        if (encendida(this)) { terminar(); return; }
        LocationRequest pedido = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 10000).build();
        LocationSettingsRequest ajustes = new LocationSettingsRequest.Builder().addLocationRequest(pedido).setAlwaysShow(true).build();
        LocationServices.getSettingsClient(this).checkLocationSettings(ajustes)
                .addOnSuccessListener(this, r -> terminar())
                .addOnFailureListener(this, e -> {
                    if (e instanceof ResolvableApiException) {
                        try {
                            ((ResolvableApiException) e).startResolutionForResult(this, ENCENDER);
                            return;
                        } catch (IntentSender.SendIntentException ignored) { }
                    }
                    // Teléfonos sin servicios de Google: solo se puede desde Ajustes.
                    if (desdeBoton()) abrir(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
                    finish();
                });
    }

    /**
     * Al entrar, InicioActivity se encarga del resto. Desde el botón de la web buscamos aquí la posición
     * (la app está al frente) y volvemos a abrir ANAVRIN con ella.
     */
    private void terminar() {
        if (!desdeBoton() || !lista(this)) { finish(); return; }
        Toast.makeText(this, "Buscando tu ubicación…", Toast.LENGTH_LONG).show();
        new Handler(Looper.getMainLooper()).postDelayed(this::finish, ESPERA_SENAL_MS);
        SenalGps.buscar(this, () -> {
            if (isFinishing() || isDestroyed()) return;
            if (SenalGps.hayReciente()) {
                startActivity(new Intent(this, InicioActivity.class)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
            }
            finish();
        });
    }

    private void abrir(Intent ajustes) {
        try { startActivity(ajustes); } catch (ActivityNotFoundException ignored) { }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == ENCENDER) terminar();
    }
}
