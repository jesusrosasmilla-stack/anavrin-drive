package pe.anavrin.drive;

import android.content.Intent;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Pantalla de entrada. Si falta el permiso de ubicación o el GPS está apagado, los pide
 * antes de abrir ANAVRIN. Se repite cada vez que se abre la app mientras siga desactivado.
 */
public class InicioActivity extends LauncherActivity {
    private static final int PEDIR_UBICACION = 71;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Si Android recreó la pantalla, el aviso anterior sigue abierto y su respuesta llegará igual.
        if (isFinishing() || savedInstanceState != null) return;
        if (shouldLaunchImmediately()) { SenalGps.buscar(this, null); return; }
        startActivityForResult(new Intent(this, ActivarUbicacionActivity.class), PEDIR_UBICACION);
    }

    @Override
    protected boolean shouldLaunchImmediately() {
        return ActivarUbicacionActivity.lista(this);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        // Acepte o no, la app se abre: la web explica para qué sirve y vuelve a ofrecerlo.
        if (requestCode == PEDIR_UBICACION) launchTwa();
    }
}
