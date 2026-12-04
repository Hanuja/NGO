<?php
declare(strict_types=1);

final class CountryMetadata
{
    private const COUNTRY_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK';

    private static ?string $suggested = null;
    private static bool $resolved = false;

    public static function isCountry(string $code): bool
    {
        return in_array(strtoupper($code), explode(' ', self::COUNTRY_CODES), true);
    }

    public static function suggestedCountry(): ?string
    {
        if (self::$resolved) {
            return self::$suggested;
        }
        self::$resolved = true;

        $ip = Request::ip();
        if (!filter_var($ip, FILTER_VALIDATE_IP) || self::isPrivateIp($ip)) {
            return null;
        }
        $template = trim((string) config('payment.country_lookup.url'));
        if ($template === '' || !str_contains($template, '{ip}')) {
            return null;
        }
        $url = str_replace('{ip}', rawurlencode($ip), $template);
        $parts = parse_url($url);
        if (!$parts || ($parts['scheme'] ?? '') !== 'https' || empty($parts['host']) || !function_exists('curl_init')) {
            return null;
        }

        try {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT        => max(1, min(10, (int) config('payment.country_lookup.timeout', 3))),
                CURLOPT_CONNECTTIMEOUT => 2,
                CURLOPT_PROTOCOLS      => CURLPROTO_HTTPS,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_USERAGENT      => config('name') . ' donation checkout',
            ]);
            $response = curl_exec($ch);
            $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            curl_close($ch);
            if ($response === false || $status !== 200) {
                return null;
            }
            $data = json_decode((string) $response, true);
            $code = strtoupper((string) ($data['country_code'] ?? $data['country'] ?? ''));
            return self::$suggested = self::isCountry($code) ? $code : null;
        } catch (Throwable $e) {
            log_error('Country suggestion unavailable', ['error' => $e->getMessage()]);
            return null;
        }
    }

    private static function isPrivateIp(string $ip): bool
    {
        return !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
    }
}
