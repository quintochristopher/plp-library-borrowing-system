<?php

namespace App\Services;

use Carbon\CarbonImmutable;

/**
 * Generates crisp, high-resolution vector SVG charts (as base64 data URIs)
 * compatible with DomPDF's php-svg-lib for institutional PDF reports.
 */
class DigitalReportChartRenderer
{
    private const COLOR_PRIMARY = '#166534'; // PLP Institutional Green

    private const COLOR_SECONDARY = '#0d9488'; // Complementary Teal

    private const COLOR_GRID = '#e2e8f0';

    private const COLOR_AXIS = '#94a3b8';

    private const COLOR_TEXT = '#334155';

    private const COLOR_MUTED = '#64748b';

    /**
     * Render Digital Activity Over Time line chart.
     *
     * @param  list<array{date: string, views: int, downloads: int, total: int}>  $points
     */
    public function renderTrendsChart(array $points, string $interval, string $activityType = 'all'): ?string
    {
        if ($points === []) {
            return null;
        }

        $showViews = $activityType === 'all' || $activityType === 'view';
        $showDownloads = $activityType === 'all' || $activityType === 'download';

        $maxValue = 0;
        foreach ($points as $point) {
            if ($showViews) {
                $maxValue = max($maxValue, $point['views']);
            }
            if ($showDownloads) {
                $maxValue = max($maxValue, $point['downloads']);
            }
        }

        if ($maxValue === 0) {
            return null;
        }

        $width = 680;
        $height = 240;
        $padLeft = 44;
        $padRight = 20;
        $padTop = 34;
        $padBottom = 38;
        $plotW = $width - $padLeft - $padRight;
        $plotH = $height - $padTop - $padBottom;

        $yTicks = 4;
        $yMax = max(4, (int) (ceil($maxValue / $yTicks) * $yTicks));

        $elements = [];

        // Horizontal gridlines & Y-axis labels
        for ($i = 0; $i <= $yTicks; $i++) {
            $val = (int) round(($yMax / $yTicks) * $i);
            $y = $padTop + $plotH - ($plotH * ($i / $yTicks));
            $yFmt = number_format($y, 1, '.', '');
            $elements[] = sprintf(
                '<line x1="%d" y1="%s" x2="%d" y2="%s" stroke="%s" stroke-width="1" stroke-dasharray="3,3" />',
                $padLeft,
                $yFmt,
                $width - $padRight,
                $yFmt,
                self::COLOR_GRID,
            );
            $elements[] = sprintf(
                '<text x="%d" y="%s" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="9.5" fill="%s">%s</text>',
                $padLeft - 8,
                number_format($y + 3.5, 1, '.', ''),
                self::COLOR_MUTED,
                number_format($val),
            );
        }

        // Baseline X-axis
        $elements[] = sprintf(
            '<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="1" />',
            $padLeft,
            $padTop + $plotH,
            $width - $padRight,
            $padTop + $plotH,
            self::COLOR_AXIS,
        );

        $count = count($points);
        $stepX = $count > 1 ? $plotW / ($count - 1) : 0;

        $buildCoords = function (string $key) use ($points, $count, $padLeft, $padTop, $plotW, $plotH, $stepX, $yMax): array {
            $coords = [];
            foreach ($points as $index => $point) {
                $x = $count === 1 ? $padLeft + ($plotW / 2) : $padLeft + ($index * $stepX);
                $val = $key === 'views' ? $point['views'] : $point['downloads'];
                $y = $padTop + $plotH - (($val / $yMax) * $plotH);
                $coords[] = [$x, $y, $val];
            }

            return $coords;
        };

        $renderSeries = function (array $coords, string $color) use ($padTop, $plotH, $count, &$elements): void {
            if ($coords === []) {
                return;
            }

            $polyPoints = [];
            foreach ($coords as [$x, $y]) {
                $polyPoints[] = number_format($x, 1, '.', '').','.number_format($y, 1, '.', '');
            }

            if ($count > 1) {
                $firstX = number_format($coords[0][0], 1, '.', '');
                $lastX = number_format($coords[$count - 1][0], 1, '.', '');
                $baseY = number_format($padTop + $plotH, 1, '.', '');
                $areaPoints = "{$firstX},{$baseY} ".implode(' ', $polyPoints)." {$lastX},{$baseY}";

                $elements[] = sprintf(
                    '<polygon points="%s" fill="%s" fill-opacity="0.10" />',
                    $areaPoints,
                    $color,
                );
                $elements[] = sprintf(
                    '<polyline points="%s" fill="none" stroke="%s" stroke-width="2.2" />',
                    implode(' ', $polyPoints),
                    $color,
                );
            }

            if ($count <= 32) {
                foreach ($coords as [$x, $y]) {
                    $elements[] = sprintf(
                        '<circle cx="%s" cy="%s" r="2.8" fill="%s" />',
                        number_format($x, 1, '.', ''),
                        number_format($y, 1, '.', ''),
                        $color,
                    );
                }
            }
        };

        if ($showViews) {
            $renderSeries($buildCoords('views'), self::COLOR_PRIMARY);
        }
        if ($showDownloads) {
            $renderSeries($buildCoords('downloads'), self::COLOR_SECONDARY);
        }

        // X-axis date labels (at most 7 evenly spaced labels)
        $labelStep = max(1, (int) ceil($count / 7));
        foreach ($points as $index => $point) {
            if ($index % $labelStep !== 0 && $index !== $count - 1) {
                continue;
            }
            $x = $count === 1 ? $padLeft + ($plotW / 2) : $padLeft + ($index * $stepX);
            $label = $this->formatDateLabel($point['date'], $interval);
            $elements[] = sprintf(
                '<text x="%s" y="%d" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="%s">%s</text>',
                number_format($x, 1, '.', ''),
                $padTop + $plotH + 18,
                self::COLOR_MUTED,
                $this->escape($label),
            );
        }

        // Legend (top-right)
        $legendX = $width - $padRight;
        if ($showDownloads) {
            $legendX -= 76;
            $elements[] = sprintf(
                '<rect x="%d" y="10" width="10" height="10" rx="2" fill="%s" />',
                $legendX,
                self::COLOR_SECONDARY,
            );
            $elements[] = sprintf(
                '<text x="%d" y="18.5" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="%s">Downloads</text>',
                $legendX + 14,
                self::COLOR_TEXT,
            );
        }
        if ($showViews) {
            $legendX -= 62;
            $elements[] = sprintf(
                '<rect x="%d" y="10" width="10" height="10" rx="2" fill="%s" />',
                $legendX,
                self::COLOR_PRIMARY,
            );
            $elements[] = sprintf(
                '<text x="%d" y="18.5" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="%s">Views</text>',
                $legendX + 14,
                self::COLOR_TEXT,
            );
        }

        return $this->wrapSvg($width, $height, implode("\n", $elements));
    }

    /**
     * Render Views vs. Downloads grouped bar chart by book.
     *
     * @param  list<array{bookId: int, title: string, shortTitle: string, views: int, downloads: int, total: int}>  $books
     */
    public function renderViewsVsDownloadsChart(array $books, string $activityType = 'all'): ?string
    {
        $books = array_slice($books, 0, 6);
        if ($books === []) {
            return null;
        }

        $showViews = $activityType === 'all' || $activityType === 'view';
        $showDownloads = $activityType === 'all' || $activityType === 'download';

        $maxValue = 0;
        foreach ($books as $book) {
            if ($showViews) {
                $maxValue = max($maxValue, $book['views']);
            }
            if ($showDownloads) {
                $maxValue = max($maxValue, $book['downloads']);
            }
        }
        if ($maxValue === 0) {
            return null;
        }

        $width = 680;
        $height = 245;
        $padLeft = 44;
        $padRight = 20;
        $padTop = 34;
        $padBottom = 56;
        $plotW = $width - $padLeft - $padRight;
        $plotH = $height - $padTop - $padBottom;

        $yTicks = 4;
        $yMax = max(4, (int) (ceil($maxValue / $yTicks) * $yTicks));

        $elements = [];

        for ($i = 0; $i <= $yTicks; $i++) {
            $val = (int) round(($yMax / $yTicks) * $i);
            $y = $padTop + $plotH - ($plotH * ($i / $yTicks));
            $yFmt = number_format($y, 1, '.', '');
            $elements[] = sprintf(
                '<line x1="%d" y1="%s" x2="%d" y2="%s" stroke="%s" stroke-width="1" stroke-dasharray="3,3" />',
                $padLeft,
                $yFmt,
                $width - $padRight,
                $yFmt,
                self::COLOR_GRID,
            );
            $elements[] = sprintf(
                '<text x="%d" y="%s" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="9.5" fill="%s">%s</text>',
                $padLeft - 8,
                number_format($y + 3.5, 1, '.', ''),
                self::COLOR_MUTED,
                number_format($val),
            );
        }

        $elements[] = sprintf(
            '<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="1" />',
            $padLeft,
            $padTop + $plotH,
            $width - $padRight,
            $padTop + $plotH,
            self::COLOR_AXIS,
        );

        $count = count($books);
        $slotW = $plotW / $count;
        $seriesCount = ($showViews ? 1 : 0) + ($showDownloads ? 1 : 0);
        $barW = min(28, max(12, ($slotW * 0.62) / max(1, $seriesCount)));
        $barGap = 4;
        $groupW = ($barW * $seriesCount) + ($barGap * max(0, $seriesCount - 1));

        foreach ($books as $index => $book) {
            $slotCenter = $padLeft + ($index * $slotW) + ($slotW / 2);
            $cursorX = $slotCenter - ($groupW / 2);

            if ($showViews) {
                $barH = ($book['views'] / $yMax) * $plotH;
                $barY = $padTop + $plotH - $barH;
                $elements[] = sprintf(
                    '<rect x="%s" y="%s" width="%s" height="%s" rx="2" fill="%s" />',
                    number_format($cursorX, 1, '.', ''),
                    number_format($barY, 1, '.', ''),
                    number_format($barW, 1, '.', ''),
                    number_format(max(0.5, $barH), 1, '.', ''),
                    self::COLOR_PRIMARY,
                );
                if ($book['views'] > 0) {
                    $elements[] = sprintf(
                        '<text x="%s" y="%s" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="8.5" fill="%s">%d</text>',
                        number_format($cursorX + ($barW / 2), 1, '.', ''),
                        number_format($barY - 4, 1, '.', ''),
                        self::COLOR_TEXT,
                        $book['views'],
                    );
                }
                $cursorX += $barW + $barGap;
            }

            if ($showDownloads) {
                $barH = ($book['downloads'] / $yMax) * $plotH;
                $barY = $padTop + $plotH - $barH;
                $elements[] = sprintf(
                    '<rect x="%s" y="%s" width="%s" height="%s" rx="2" fill="%s" />',
                    number_format($cursorX, 1, '.', ''),
                    number_format($barY, 1, '.', ''),
                    number_format($barW, 1, '.', ''),
                    number_format(max(0.5, $barH), 1, '.', ''),
                    self::COLOR_SECONDARY,
                );
                if ($book['downloads'] > 0) {
                    $elements[] = sprintf(
                        '<text x="%s" y="%s" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="8.5" fill="%s">%d</text>',
                        number_format($cursorX + ($barW / 2), 1, '.', ''),
                        number_format($barY - 4, 1, '.', ''),
                        self::COLOR_TEXT,
                        $book['downloads'],
                    );
                }
            }

            // Two-line wrapped label under each book slot
            $lines = $this->wrapLabel($book['title'], 16, 2);
            foreach ($lines as $lineIdx => $lineText) {
                $elements[] = sprintf(
                    '<text x="%s" y="%d" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="8.5" fill="%s">%s</text>',
                    number_format($slotCenter, 1, '.', ''),
                    $padTop + $plotH + 16 + ($lineIdx * 12),
                    self::COLOR_MUTED,
                    $this->escape($lineText),
                );
            }
        }

        // Legend
        $legendX = $width - $padRight;
        if ($showDownloads) {
            $legendX -= 76;
            $elements[] = sprintf('<rect x="%d" y="10" width="10" height="10" rx="2" fill="%s" />', $legendX, self::COLOR_SECONDARY);
            $elements[] = sprintf('<text x="%d" y="18.5" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="%s">Downloads</text>', $legendX + 14, self::COLOR_TEXT);
        }
        if ($showViews) {
            $legendX -= 62;
            $elements[] = sprintf('<rect x="%d" y="10" width="10" height="10" rx="2" fill="%s" />', $legendX, self::COLOR_PRIMARY);
            $elements[] = sprintf('<text x="%d" y="18.5" font-family="Helvetica, Arial, sans-serif" font-size="10" fill="%s">Views</text>', $legendX + 14, self::COLOR_TEXT);
        }

        return $this->wrapSvg($width, $height, implode("\n", $elements));
    }

    /**
     * Render Activity Distribution donut chart (Views vs Downloads).
     */
    public function renderDistributionChart(int $views, int $downloads): ?string
    {
        $total = $views + $downloads;
        if ($total === 0) {
            return null;
        }

        $width = 500;
        $height = 180;
        $cx = 105.0;
        $cy = 90.0;
        $outerR = 68.0;
        $innerR = 44.0;

        $viewRatio = $views / $total;
        $downloadRatio = $downloads / $total;

        $elements = [];

        if ($views === $total) {
            $elements[] = sprintf(
                '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="none" stroke="%s" stroke-width="%.1f" />',
                $cx,
                $cy,
                ($outerR + $innerR) / 2,
                self::COLOR_PRIMARY,
                $outerR - $innerR,
            );
        } elseif ($downloads === $total) {
            $elements[] = sprintf(
                '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="none" stroke="%s" stroke-width="%.1f" />',
                $cx,
                $cy,
                ($outerR + $innerR) / 2,
                self::COLOR_SECONDARY,
                $outerR - $innerR,
            );
        } else {
            $viewAngle = $viewRatio * 360.0;
            $elements[] = $this->donutArcPath($cx, $cy, $outerR, $innerR, 0.0, $viewAngle, self::COLOR_PRIMARY);
            $elements[] = $this->donutArcPath($cx, $cy, $outerR, $innerR, $viewAngle, 360.0, self::COLOR_SECONDARY);
        }

        // Center total callout
        $elements[] = sprintf(
            '<text x="%.1f" y="%.1f" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="17" fill="%s">%s</text>',
            $cx,
            $cy + 2,
            self::COLOR_TEXT,
            number_format($total),
        );
        $elements[] = sprintf(
            '<text x="%.1f" y="%.1f" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="%s">Total Activities</text>',
            $cx,
            $cy + 16,
            self::COLOR_MUTED,
        );

        // Right-side detailed breakdown
        $legendX = 215;
        $viewPct = round($viewRatio * 100, 1);
        $downloadPct = round($downloadRatio * 100, 1);

        // Views row
        $elements[] = sprintf('<rect x="%d" y="48" width="12" height="12" rx="2" fill="%s" />', $legendX, self::COLOR_PRIMARY);
        $elements[] = sprintf(
            '<text x="%d" y="58" font-family="Helvetica, Arial, sans-serif" font-size="10.5" fill="%s">Digital Book Views</text>',
            $legendX + 20,
            self::COLOR_TEXT,
        );
        $elements[] = sprintf(
            '<text x="%d" y="74" font-family="Helvetica, Arial, sans-serif" font-size="10.5" fill="%s">%s views (%.1f%% of total activity)</text>',
            $legendX + 20,
            self::COLOR_MUTED,
            number_format($views),
            $viewPct,
        );

        // Downloads row
        $elements[] = sprintf('<rect x="%d" y="102" width="12" height="12" rx="2" fill="%s" />', $legendX, self::COLOR_SECONDARY);
        $elements[] = sprintf(
            '<text x="%d" y="112" font-family="Helvetica, Arial, sans-serif" font-size="10.5" fill="%s">PDF Downloads</text>',
            $legendX + 20,
            self::COLOR_TEXT,
        );
        $elements[] = sprintf(
            '<text x="%d" y="128" font-family="Helvetica, Arial, sans-serif" font-size="10.5" fill="%s">%s downloads (%.1f%% of total activity)</text>',
            $legendX + 20,
            self::COLOR_MUTED,
            number_format($downloads),
            $downloadPct,
        );

        return $this->wrapSvg($width, $height, implode("\n", $elements));
    }

    private function donutArcPath(
        float $cx,
        float $cy,
        float $outerR,
        float $innerR,
        float $startDeg,
        float $endDeg,
        string $fill,
    ): string {
        $startRad = deg2rad($startDeg - 90.0);
        $endRad = deg2rad($endDeg - 90.0);

        $x1 = $cx + $outerR * cos($startRad);
        $y1 = $cy + $outerR * sin($startRad);
        $x2 = $cx + $outerR * cos($endRad);
        $y2 = $cy + $outerR * sin($endRad);

        $x3 = $cx + $innerR * cos($endRad);
        $y3 = $cy + $innerR * sin($endRad);
        $x4 = $cx + $innerR * cos($startRad);
        $y4 = $cy + $innerR * sin($startRad);

        $largeArc = ($endDeg - $startDeg) > 180.0 ? 1 : 0;

        $d = sprintf(
            'M %.2f %.2f A %.2f %.2f 0 %d 1 %.2f %.2f L %.2f %.2f A %.2f %.2f 0 %d 0 %.2f %.2f Z',
            $x1,
            $y1,
            $outerR,
            $outerR,
            $largeArc,
            $x2,
            $y2,
            $x3,
            $y3,
            $innerR,
            $innerR,
            $largeArc,
            $x4,
            $y4,
        );

        return sprintf('<path d="%s" fill="%s" />', $d, $fill);
    }

    private function formatDateLabel(string $date, string $interval): string
    {
        $parsed = CarbonImmutable::parse($date, 'UTC');

        return $interval === 'monthly'
            ? $parsed->format('M y')
            : $parsed->format('M j');
    }

    /**
     * @return list<string>
     */
    private function wrapLabel(string $text, int $maxChars, int $maxLines): array
    {
        $words = preg_split('/\s+/', trim($text)) ?: [];
        $lines = [];
        $current = '';

        foreach ($words as $word) {
            $candidate = $current === '' ? $word : $current.' '.$word;
            if (mb_strlen($candidate) <= $maxChars) {
                $current = $candidate;
            } else {
                if ($current !== '') {
                    $lines[] = $current;
                }
                $current = mb_strlen($word) > $maxChars ? mb_substr($word, 0, $maxChars - 3).'...' : $word;
                if (count($lines) >= $maxLines - 1) {
                    break;
                }
            }
        }

        if ($current !== '' && count($lines) < $maxLines) {
            $lines[] = $current;
        }

        if (count($lines) === $maxLines) {
            $joined = implode(' ', $lines);
            if (mb_strlen($joined) < mb_strlen(trim($text))) {
                $last = $lines[$maxLines - 1];
                $lines[$maxLines - 1] = mb_strlen($last) >= $maxChars
                    ? mb_substr($last, 0, $maxChars - 3).'...'
                    : $last.'...';
            }
        }

        return array_values($lines);
    }

    private function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    private function wrapSvg(int $width, int $height, string $body): string
    {
        $svg = sprintf(
            '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>',
            $width,
            $height,
            $width,
            $height,
            $body,
        );

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}
