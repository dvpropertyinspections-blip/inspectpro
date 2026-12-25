package ca.dvproperty.inspectpro;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.barcode.BarcodeScanner;
import com.google.mlkit.vision.barcode.BarcodeScanning;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/** Reads text and barcodes from a photo on the phone itself. Free, works offline, the photo is not uploaded. */
@CapacitorPlugin(name = "LabelReader")
public class LabelReaderPlugin extends Plugin {

    // Kept open between photos: starting a reader takes longer than reading a label.
    private TextRecognizer reader;
    private BarcodeScanner scanner;

    private synchronized TextRecognizer reader() {
        if (reader == null) reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        return reader;
    }

    private synchronized BarcodeScanner scanner() {
        if (scanner == null) scanner = BarcodeScanning.getClient();
        return scanner;
    }

    @Override
    protected void handleOnDestroy() {
        if (reader != null) reader.close();
        if (scanner != null) scanner.close();
        reader = null;
        scanner = null;
    }

    @PluginMethod
    public void read(PluginCall call) {
        try {
            String b64 = call.getString("image");
            if (b64 == null) {
                call.reject("No photo");
                return;
            }
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (bmp == null) {
                call.reject("The photo could not be opened");
                return;
            }
            InputImage image = InputImage.fromBitmap(bmp, 0);
            boolean wantCodes = Boolean.TRUE.equals(call.getBoolean("barcodes", false));
            reader()
                .process(image)
                .addOnSuccessListener(text -> {
                    JSObject out = new JSObject();
                    out.put("lines", lines(text));
                    if (wantCodes) codes(image, out, call);
                    else call.resolve(out);
                })
                .addOnFailureListener(e -> call.reject("Text reader: " + e.getMessage()));
        } catch (Exception e) {
            call.reject("Text reader: " + e.getMessage());
        }
    }

    private JSArray lines(Text text) {
        JSArray list = new JSArray();
        for (Text.TextBlock block : text.getTextBlocks()) {
            for (Text.Line line : block.getLines()) {
                Rect r = line.getBoundingBox();
                if (r == null) continue;
                JSObject o = new JSObject();
                o.put("t", line.getText());
                o.put("x", r.left);
                o.put("y", r.top);
                o.put("w", r.width());
                o.put("h", r.height());
                list.put(o);
            }
        }
        return list;
    }

    private void codes(InputImage image, JSObject out, PluginCall call) {
        scanner()
            .process(image)
            .addOnSuccessListener(found -> {
                JSArray list = new JSArray();
                for (Barcode b : found) if (b.getRawValue() != null) list.put(b.getRawValue());
                out.put("barcodes", list);
            })
            // Text is still useful when no barcode can be read, so the answer is sent either way.
            .addOnCompleteListener(t -> call.resolve(out));
    }
}
