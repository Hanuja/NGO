<?php
declare(strict_types=1);

/**
 * Tiny dependency-free PDF writer (A4, Helvetica core fonts, text/lines/rectangles).
 * Coordinates are in points with the origin at the TOP-LEFT of the page.
 */
final class Pdf
{
    public const W = 595.28;
    public const H = 841.89;

    private array $pages = [];
    private int $current = -1;

    public function addPage(): self
    {
        $this->pages[] = '';
        $this->current = count($this->pages) - 1;
        return $this;
    }

    public function pageCount(): int
    {
        return count($this->pages);
    }

    public function rect(float $x, float $y, float $w, float $h, array $fill, ?array $stroke = null): self
    {
        $cmd = sprintf("%s rg\n", $this->rgb($fill));
        if ($stroke) {
            $cmd .= sprintf("%s RG\n", $this->rgb($stroke));
        }
        $cmd .= sprintf("%.2F %.2F %.2F %.2F re %s\n", $x, self::H - $y - $h, $w, $h, $stroke ? 'B' : 'f');
        return $this->write($cmd);
    }

    public function line(float $x1, float $y1, float $x2, float $y2, array $color = [0.8, 0.85, 0.9], float $width = 0.8): self
    {
        return $this->write(sprintf(
            "%s RG %.2F w %.2F %.2F m %.2F %.2F l S\n",
            $this->rgb($color), $width, $x1, self::H - $y1, $x2, self::H - $y2
        ));
    }

    /** @param string $align left|right|center (x is the anchor) */
    public function text(float $x, float $y, string $text, float $size = 10, bool $bold = false, array $color = [0.04, 0.15, 0.25], string $align = 'left'): self
    {
        $encoded = $this->encode($text);
        $width = $this->textWidth($encoded, $size, $bold);
        if ($align === 'right') {
            $x -= $width;
        } elseif ($align === 'center') {
            $x -= $width / 2;
        }
        return $this->write(sprintf(
            "BT /%s %.2F Tf %s rg %.2F %.2F Td (%s) Tj ET\n",
            $bold ? 'F2' : 'F1', $size, $this->rgb($color), $x, self::H - $y, $this->escape($encoded)
        ));
    }

    /** Write wrapped text, returns the y position after the last line. */
    public function paragraph(float $x, float $y, float $maxWidth, string $text, float $size = 10, bool $bold = false, array $color = [0.35, 0.42, 0.49], float $leading = 1.45): float
    {
        foreach (preg_split('/\R/', $text) as $para) {
            $line = '';
            foreach (preg_split('/\s+/', trim($para)) as $word) {
                $try = $line === '' ? $word : $line . ' ' . $word;
                if ($this->textWidth($this->encode($try), $size, $bold) > $maxWidth && $line !== '') {
                    $this->text($x, $y, $line, $size, $bold, $color);
                    $y += $size * $leading;
                    $line = $word;
                } else {
                    $line = $try;
                }
            }
            if ($line !== '') {
                $this->text($x, $y, $line, $size, $bold, $color);
                $y += $size * $leading;
            }
        }
        return $y;
    }

    public function output(string $title = 'Document'): string
    {
        if (!$this->pages) {
            $this->addPage();
        }
        $objects = [];
        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $fontRegular = 3;
        $fontBold = 4;
        $objects[$fontRegular] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objects[$fontBold] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        $objects[5] = sprintf('<< /Title (%s) /Producer (OUR PEOPLE) /CreationDate (D:%s) >>', $this->escape($this->encode($title)), gmdate('YmdHis'));

        $kids = [];
        $n = 6;
        foreach ($this->pages as $content) {
            $pageId = $n++;
            $contentId = $n++;
            $kids[] = "{$pageId} 0 R";
            $objects[$pageId] = sprintf(
                '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 %d 0 R /F2 %d 0 R >> >> /Contents %d 0 R >>',
                self::W, self::H, $fontRegular, $fontBold, $contentId
            );
            $objects[$contentId] = sprintf("<< /Length %d >>\nstream\n%s\nendstream", strlen($content), $content);
        }
        $objects[2] = sprintf('<< /Type /Pages /Kids [%s] /Count %d >>', implode(' ', $kids), count($kids));
        ksort($objects);

        $out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [];
        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($out);
            $out .= "{$id} 0 obj\n{$body}\nendobj\n";
        }
        $xref = strlen($out);
        $max = max(array_keys($objects));
        $out .= "xref\n0 " . ($max + 1) . "\n0000000000 65535 f \n";
        for ($i = 1; $i <= $max; $i++) {
            $out .= isset($offsets[$i]) ? sprintf("%010d 00000 n \n", $offsets[$i]) : "0000000000 65535 f \n";
        }
        $out .= sprintf("trailer\n<< /Size %d /Root 1 0 R /Info 5 0 R >>\nstartxref\n%d\n%%%%EOF", $max + 1, $xref);
        return $out;
    }

    private function write(string $cmd): self
    {
        if ($this->current < 0) {
            $this->addPage();
        }
        $this->pages[$this->current] .= $cmd;
        return $this;
    }

    private function rgb(array $c): string
    {
        return sprintf('%.3F %.3F %.3F', $c[0], $c[1], $c[2]);
    }

    private function encode(string $text): string
    {
        $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $text);
        return $converted === false ? preg_replace('/[^\x20-\x7E]/', '?', $text) : $converted;
    }

    private function escape(string $s): string
    {
        return str_replace(['\\', '(', ')', "\r", "\n"], ['\\\\', '\\(', '\\)', '', ' '], $s);
    }

    /** Approximate Helvetica metrics (units per 1000). Good enough for alignment and wrapping. */
    private function textWidth(string $s, float $size, bool $bold): float
    {
        $w = 0;
        $len = strlen($s);
        for ($i = 0; $i < $len; $i++) {
            $c = $s[$i];
            $w += match (true) {
                $c === ' ' => 278,
                str_contains('.,;:!|il\'', $c) => 250,
                str_contains('ftrIj()[]', $c) => 333,
                ctype_digit($c) => 556,
                str_contains('mwMW', $c) => 850,
                ctype_upper($c) => 690,
                default => 540,
            };
        }
        return $w * $size / 1000 * ($bold ? 1.05 : 1);
    }
}
