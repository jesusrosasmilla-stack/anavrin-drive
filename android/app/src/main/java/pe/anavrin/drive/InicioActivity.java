package pe.anavrin.drive;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Pantalla de entrada. Si falta el permiso de ubicación o el GPS está apagado, los pide antes de abrir
 * ANAVRIN (cada vez que se abre la app mientras siga desactivado). Luego toma la ubicación mientras la app
 * está al frente y se la entrega a la web en la dirección, para no depender de que Chrome la consiga después.
 */
public class InicioActivity extends LauncherActivity {
    private static final int PEDIR_UBICACION = 71;
    private static final long ESPERA_SENAL_MS = 5000;
    private static final String PIDIENDO = "pidiendo";
    private final Handler reloj = new Handler(Looper.getMainLooper());
    private boolean pidiendo;
    private boolean abierta;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (isFinishing()) return;
        // Si Android recreó la pantalla, el aviso anterior sigue abierto y su respuesta llegará igual.
        pidiendo = savedInstanceState != null && savedInstanceState.getBoolean(PIDIENDO);
        if (pidiendo) return;
        if (ActivarUbicacionActivity.lista(this)) { ubicarYAbrir(); return; }
        pidiendo = true;
        startActivityForResult(new Intent(this, ActivarUbicacionActivity.class), PEDIR_UBICACION);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putBoolean(PIDIENDO, pidiendo);
    }

    /** Nunca de inmediato: primero la ubicación. La abre abrir(). */
    @Override
    protected boolean shouldLaunchImmediately() {
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != PEDIR_UBICACION) return;
        pidiendo = false;
        // Acepte o no, la app se abre: la web explica para qué sirve y vuelve a ofrecerlo.
        ubicarYAbrir();
    }

    private void ubicarYAbrir() {
        reloj.postDelayed(this::abrir, ESPERA_SENAL_MS);
        SenalGps.buscar(this, this::abrir);
    }

    private void abrir() {
        if (abierta || isFinishing() || isDestroyed()) return;
        abierta = true;
        reloj.removeCallbacksAndMessages(null);
        launchTwa();
    }

    /** La posición va en el fragmento (#gps=...), que el navegador nunca envía al servidor. */
    @Override
    protected Uri getLaunchingUrl() {
        Uri url = super.getLaunchingUrl();
        String gps = SenalGps.paraLaWeb();
        return gps == null ? url : url.buildUpon().encodedFragment("gps=" + gps).build();
    }

    @Override
    protected void onDestroy() {
        reloj.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
