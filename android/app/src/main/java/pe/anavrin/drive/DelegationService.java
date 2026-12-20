package pe.anavrin.drive;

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
        registerExtraCommandHandler(new LocationDelegationExtraCommandHandler());
    }
}
