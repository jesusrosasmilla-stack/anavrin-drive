package pe.anavrin.drive;

import android.content.Context;
import android.os.Bundle;

import androidx.annotation.Nullable;
import androidx.browser.trusted.TrustedWebActivityCallbackRemote;

import com.google.androidbrowserhelper.locationdelegation.LocationDelegationExtraCommandHandler;

/**
 * Servicio de la app que le da a la web el permiso de ubicación del teléfono.
 * Así, cuando ANAVRIN pide la ubicación para recogerte, Android muestra el aviso
 * "¿Permitir que ANAVRIN DRIVE acceda a tu ubicación?" y el GPS funciona dentro de la app.
 */
public class DelegationService extends com.google.androidbrowserhelper.trusted.DelegationService {
    @Override
    public void onCreate() {
        super.onCreate();
        registerExtraCommandHandler(new UbicacionHandler());
    }

    private static class UbicacionHandler extends LocationDelegationExtraCommandHandler {
        private boolean buscando;

        @Override
        public Bundle handleExtraCommand(Context context, String commandName, Bundle args,
                @Nullable TrustedWebActivityCallbackRemote callback) {
            // La web insiste cada pocos segundos: basta con una búsqueda a la vez.
            if ("startLocation".equals(commandName) && !buscando) {
                buscando = true;
                SenalGps.buscar(context, () -> buscando = false);
            }
            return super.handleExtraCommand(context, commandName, args, callback);
        }
    }
}
