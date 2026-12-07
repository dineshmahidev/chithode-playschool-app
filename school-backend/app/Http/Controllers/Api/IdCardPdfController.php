<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class IdCardPdfController extends Controller
{
    // Standard CR80 ID card size in PDF points (1/72 inch): 85.6mm x 54mm.
    private const CARD_WIDTH_PT = 242.65;
    private const CARD_HEIGHT_PT = 153.07;

    /**
     * Accept a rendered ID card image (view-shot) and return an exact-size PDF.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'image' => 'required|string',
            'name'  => 'nullable|string|max:120',
        ]);

        $dataUri = $validated['image'];

        if (!preg_match('/^data:image\/(png|jpe?g);base64,(.+)$/s', $dataUri, $matches)) {
            return response()->json(['message' => 'Invalid image data'], 422);
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false || $binary === '') {
            return response()->json(['message' => 'Invalid base64 image'], 422);
        }

        $source = @imagecreatefromstring($binary);
        if (!$source) {
            return response()->json(['message' => 'Unsupported image format'], 422);
        }

        $width  = imagesx($source);
        $height = imagesy($source);

        // Flatten any transparency onto a white background (print-safe).
        $canvas = imagecreatetruecolor($width, $height);
        $white  = imagecolorallocate($canvas, 255, 255, 255);
        imagefilledrectangle($canvas, 0, 0, $width, $height, $white);
        imagealphablending($canvas, true);
        imagecopy($canvas, $source, 0, 0, 0, 0, $width, $height);
        imagedestroy($source);

        ob_start();
        imagejpeg($canvas, null, 95);
        $jpegData = ob_get_clean();
        imagedestroy($canvas);

        $pdf = $this->buildPdf($jpegData, $width, $height);

        $directory = public_path('uploads/idcards');
        if (!is_dir($directory)) {
            mkdir($directory, 0777, true);
        }

        $safeName = preg_replace('/[^A-Za-z0-9_-]+/', '_', (string) ($validated['name'] ?? 'student'));
        $safeName = trim($safeName, '_') ?: 'student';
        $filename = 'idcard_' . $safeName . '_' . uniqid() . '.pdf';

        file_put_contents($directory . DIRECTORY_SEPARATOR . $filename, $pdf);

        return response()->json([
            'url'      => $request->root() . '/uploads/idcards/' . $filename,
            'filename' => $filename,
        ]);
    }

    /**
     * Build a minimal single-page PDF embedding the JPEG at exact CR80 dimensions.
     */
    private function buildPdf(string $jpeg, int $imageWidth, int $imageHeight): string
    {
        $pageWidth  = self::CARD_WIDTH_PT;
        $pageHeight = self::CARD_HEIGHT_PT;

        $content = "q\n{$pageWidth} 0 0 {$pageHeight} 0 0 cm\n/Im0 Do\nQ\n";

        $objects = [
            1 => '<< /Type /Catalog /Pages 2 0 R >>',
            2 => '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            3 => "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {$pageWidth} {$pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
            4 => "<< /Type /XObject /Subtype /Image /Width {$imageWidth} /Height {$imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($jpeg) . " >>\nstream\n" . $jpeg . "\nendstream",
            5 => '<< /Length ' . strlen($content) . " >>\nstream\n" . $content . "\nendstream",
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];

        for ($i = 1; $i <= 5; $i++) {
            $offsets[$i] = strlen($pdf);
            $pdf .= $i . " 0 obj\n" . $objects[$i] . "\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $pdf .= "xref\n0 6\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= 5; $i++) {
            $pdf .= str_pad((string) $offsets[$i], 10, '0', STR_PAD_LEFT) . " 00000 n \n";
        }
        $pdf .= "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }
}
