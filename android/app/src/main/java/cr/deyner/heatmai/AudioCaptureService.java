package cr.deyner.heatmai;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import androidx.annotation.RequiresApi;

/** Lee el audio que suena en el teléfono y detecta golpes de bajo. */
@RequiresApi(Build.VERSION_CODES.Q)
public class AudioCaptureService extends Service {

    public interface Listener {
        void onLevel(double level, boolean beat);
        void onStopped();
    }

    static Listener listener;

    private static final int RATE = 44100;
    private static final int BLOCK = 1024;

    private MediaProjection projection;
    private AudioRecord record;
    private Thread reader;
    private volatile boolean running;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Android exige la notificación antes de pedir la proyección
        NotificationChannel channel =
            new NotificationChannel("audio", "Captura de audio", NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        Notification notification = new Notification.Builder(this, "audio")
            .setContentTitle("Heat Libre escucha la música")
            .setSmallIcon(R.drawable.ic_heat_foreground)
            .build();
        startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);

        if (!running && intent != null) {
            try {
                begin(intent.getIntExtra("code", 0), intent.getParcelableExtra("data"));
            } catch (Exception error) {
                stopSelf();
            }
        }
        return START_NOT_STICKY;
    }

    @SuppressLint("MissingPermission")
    private void begin(int code, Intent data) {
        projection = getSystemService(MediaProjectionManager.class).getMediaProjection(code, data);
        projection.registerCallback(new MediaProjection.Callback() {
            @Override
            public void onStop() {
                stopSelf();
            }
        }, new Handler(Looper.getMainLooper()));

        AudioPlaybackCaptureConfiguration config = new AudioPlaybackCaptureConfiguration.Builder(projection)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)
            .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
            .build();
        AudioFormat format = new AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(RATE)
            .setChannelMask(AudioFormat.CHANNEL_IN_MONO)
            .build();
        record = new AudioRecord.Builder()
            .setAudioFormat(format)
            .setBufferSizeInBytes(BLOCK * 8)
            .setAudioPlaybackCaptureConfig(config)
            .build();
        record.startRecording();
        running = true;
        reader = new Thread(this::read);
        reader.start();
    }

    private void read() {
        short[] samples = new short[BLOCK];
        double[] history = new double[43]; // cerca de 1 segundo
        double low = 0;
        int index = 0;
        long lastBeat = 0;
        while (running) {
            int count = record.read(samples, 0, BLOCK);
            if (count <= 0) break;
            double total = 0;
            double bass = 0;
            for (int i = 0; i < count; i++) {
                double x = samples[i] / 32768.0;
                low += 0.021 * (x - low); // filtro pasa bajos, unos 150 Hz
                total += x * x;
                bass += low * low;
            }
            double level = Math.sqrt(total / count);
            double energy = Math.sqrt(bass / count);
            double average = 0;
            for (double value : history) average += value / history.length;
            history[index++ % history.length] = energy;
            long now = SystemClock.elapsedRealtime();
            boolean beat = energy > 0.01 && energy > average * 1.35 && now - lastBeat > 250;
            if (beat) lastBeat = now;
            Listener current = listener;
            if (current != null) current.onLevel(level, beat);
        }
    }

    @Override
    public void onDestroy() {
        running = false;
        if (record != null) {
            if (reader != null) {
                record.stop();
                try {
                    reader.join(500);
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }
            record.release();
            record = null;
        }
        if (projection != null) projection.stop();
        projection = null;
        if (listener != null) listener.onStopped();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
