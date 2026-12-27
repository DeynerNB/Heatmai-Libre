package cr.deyner.heatmai;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Recibe el texto que otra app comparte con Heatmai Libre. */
@CapacitorPlugin(name = "SharedLink")
public class SharedLinkPlugin extends Plugin {

    @Override
    public void load() {
        receive(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        receive(intent);
    }

    private void receive(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        // Al abrir desde recientes llega otra vez el mismo intent
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null) return;
        intent.removeExtra(Intent.EXTRA_TEXT);
        // Se retiene hasta que la página esté escuchando
        notifyListeners("shared", new JSObject().put("text", text), true);
    }
}
