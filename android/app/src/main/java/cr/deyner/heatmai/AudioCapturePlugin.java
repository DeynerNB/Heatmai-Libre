package cr.deyner.heatmai;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.projection.MediaProjectionConfig;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "AudioCapture",
    permissions = { @Permission(alias = "audio", strings = { Manifest.permission.RECORD_AUDIO }) }
)
public class AudioCapturePlugin extends Plugin implements AudioCaptureService.Listener {

    @PluginMethod
    public void start(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Requiere Android 10 o superior");
        } else if (getPermissionState("audio") != PermissionState.GRANTED) {
            requestPermissionForAlias("audio", call, "onPermission");
        } else {
            askCapture(call);
        }
    }

    @PermissionCallback
    private void onPermission(PluginCall call) {
        if (getPermissionState("audio") == PermissionState.GRANTED) askCapture(call);
        else call.reject("Falta el permiso de audio");
    }

    private void askCapture(PluginCall call) {
        MediaProjectionManager manager =
            (MediaProjectionManager) getContext().getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        // Desde Android 14 se pide la pantalla completa, para oír a otras apps
        Intent intent = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
            ? manager.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay())
            : manager.createScreenCaptureIntent();
        startActivityForResult(call, intent, "onCapture");
    }

    @ActivityCallback
    private void onCapture(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Captura cancelada");
            return;
        }
        AudioCaptureService.listener = this;
        Intent service = new Intent(getContext(), AudioCaptureService.class)
            .putExtra("code", result.getResultCode())
            .putExtra("data", result.getData());
        getContext().startForegroundService(service);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), AudioCaptureService.class));
        call.resolve();
    }

    @Override
    public void onLevel(double level, boolean beat) {
        notifyListeners("level", new JSObject().put("level", level).put("beat", beat));
    }

    @Override
    public void onStopped() {
        notifyListeners("stopped", new JSObject());
    }

    @Override
    protected void handleOnDestroy() {
        getContext().stopService(new Intent(getContext(), AudioCaptureService.class));
        AudioCaptureService.listener = null;
    }
}
