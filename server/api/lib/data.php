<?php
// Miftari Vision API — shop data for visitors (public snapshot) and staff (full snapshot, sync, change feed,
// backup export / import).
declare(strict_types=1);

/* ------------------------------------------------------------------ */
/* Public snapshot: what every visitor's browser needs, nothing more   */
/* ------------------------------------------------------------------ */

const MV_PRIVATE_SETTINGS = ['adminEmail', 'integrations', 'notifications'];

function mv_public_settings(array $s): array
{
    foreach (MV_PRIVATE_SETTINGS as $k) unset($s[$k]);
    return $s;
}

function mv_public_product(array $p): array
{
    unset($p['cost'], $p['barcode'], $p['incoming']);
    return $p;
}

/**
 * Code discounts stay private unless an offer that is running now advertises them. An automatic one that starts later is
 * sent along: an open page needs it to change its prices at the right moment, as the server does.
 */
function mv_public_discounts(array $discounts, array $offers): array
{
    $advertised = [];
    foreach ($offers as $o) {
        if (mv_offer_state($o) === 'active' && !empty($o['discountId'])) $advertised[(string) $o['discountId']] = true;
    }
    $out = [];
    foreach ($discounts as $d) {
        if (($d['status'] ?? '') === 'draft') continue;
        if (($d['method'] ?? 'auto') === 'code' && empty($advertised[(string) ($d['id'] ?? '')])) continue;
        $out[] = mv_public_discount($d);
    }
    return $out;
}

/** Without the staff's own notes and internal name ("title"): customers see the public title or the code. */
function mv_public_discount(array $d): array
{
    unset($d['title'], $d['tags'], $d['note'], $d['notes'], $d['createdBy']);
    return $d;
}

/**
 * The collections visitors get: the published ones, and of an unpublished one that a discount works with only what decides
 * which products are in it. The page prices the bag with the same rules as the server; without that collection it would show
 * another total and every order would be refused. All rules count, also a code that is looked up later (POST coupon). The
 * collection of a running offer comes along too: its page lists those products.
 */
function mv_public_collections(array $collections, array $discounts, array $offers, bool $staff = false): array
{
    $used = [];
    foreach ($offers as $o) if (mv_offer_state($o) === 'active' && is_string($o['collectionId'] ?? null)) $used[$o['collectionId']] = true;
    foreach ($discounts as $d) {
        if (($d['status'] ?? '') === 'draft') continue;
        $b = $d['bxgy'] ?? [];
        foreach ([[$d['appliesTo']['scope'] ?? '', $d['appliesTo']['ids'] ?? []], [$b['buyScope'] ?? '', $b['buyIds'] ?? []], [$b['getScope'] ?? '', $b['getIds'] ?? []]] as [$scope, $ids]) {
            if ($scope === 'collections') $used += array_fill_keys(array_filter((array) $ids, 'is_string'), true);
        }
    }
    $none = ['me' => '', 'sq' => '', 'en' => ''];
    $out = [];
    foreach ($collections as $c) {
        if (!empty($c['published'])) $out[] = $c;
        elseif (isset($used[$c['id'] ?? ''])) {
            $out[] = $staff ? $c : ['id' => $c['id'], 'slug' => '', 'title' => $none, 'description' => $none, 'image' => '', 'kind' => $c['kind'] ?? 'manual',
                'productIds' => $c['productIds'] ?? [], 'match' => $c['match'] ?? 'all', 'rules' => $c['rules'] ?? [], 'sort' => $c['sort'] ?? 'manual', 'published' => false];
        }
    }
    return $out;
}

/** The discounts on a customer's order, without their internal names. */
function mv_public_applied($applied): array
{
    return array_values(array_map(function ($a) {
        unset($a['title']);
        return $a;
    }, array_filter((array) $applied, 'is_array')));
}

function mv_public_offer(array $o): array
{
    if (isset($o['metrics']) && is_array($o['metrics'])) {
        foreach ($o['metrics'] as $k => $v) if (is_int($v) || is_float($v)) $o['metrics'][$k] = 0;
    }
    unset($o['notes'], $o['note'], $o['owner'], $o['approvals']);
    return $o;
}

/** draft / paused (stored) · scheduled / expired / active (from its dates): offerState() of src/lib/offers.ts. */
function mv_offer_state(array $o, ?int $now = null): string
{
    $now ??= mv_ms();
    $status = (string) ($o['status'] ?? 'draft');
    if ($status === 'draft' || $status === 'paused') return $status;
    if ((mv_parse_ms($o['startsAt'] ?? null) ?? 0) > $now) return 'scheduled';
    return ($end = mv_parse_ms($o['endsAt'] ?? null)) !== null && $end <= $now ? 'expired' : 'active';
}

/** Offers visitors may know of: the running ones, and those that are over (their page says so). */
function mv_public_offers(array $offers): array
{
    return array_values(array_map('mv_public_offer', array_filter($offers, fn($o) => in_array(mv_offer_state($o), ['active', 'expired'], true))));
}

/** Booked times without anyone's details: enough to show which slots are taken. */
function mv_public_bookings(array $bookings): array
{
    $from = mv_ms() - 86400000;
    $out = [];
    foreach ($bookings as $b) {
        if (!in_array($b['status'] ?? '', ['pending', 'confirmed', 'done'], true)) continue;
        $t = mv_parse_ms($b['start'] ?? null);
        if ($t === null || $t < $from) continue;
        $out[] = [
            'id' => (string) $b['id'], 'serviceId' => (string) ($b['serviceId'] ?? ''), 'staffId' => (string) ($b['staffId'] ?? ''),
            'customerName' => '', 'phone' => '', 'start' => (string) $b['start'], 'durationMin' => (int) ($b['durationMin'] ?? 60),
            'status' => (string) $b['status'], 'location' => (string) ($b['location'] ?? ''), 'createdAt' => (string) ($b['createdAt'] ?? ''),
        ];
    }
    return $out;
}

function mv_public_staff(array $staff): array
{
    $out = [];
    foreach ($staff as $m) {
        $out[] = [
            'id' => (string) $m['id'], 'name' => (string) ($m['name'] ?? ''), 'email' => '', 'role' => (string) ($m['role'] ?? 'reception'),
            'color' => (string) ($m['color'] ?? ''), 'active' => (bool) ($m['active'] ?? true),
        ] + (isset($m['title']) ? ['title' => $m['title']] : []);
    }
    return $out;
}

/** For visitors: only the people a service can be booked with, without the role they have in the CMS. */
function mv_bookable_staff(array $staff, array $services): array
{
    $ids = array_merge([], ...array_map(fn($s) => (array) ($s['staffIds'] ?? []), $services));
    return array_values(array_map(fn($m) => ['role' => 'reception'] + $m, array_filter($staff, fn($m) => $m['active'] && in_array($m['id'], $ids, true))));
}

/**
 * When a page or an article is public (src/lib/publishing.ts, the same rule): 'draft', 'hidden' = opens only by its own
 * address, 'scheduled' = its publish date has not come yet, 'published'.
 */
function mv_content_state(array $r, ?int $now = null): string
{
    if (empty($r['published'])) return 'draft';
    if (!empty($r['hidden'])) return 'hidden';
    return (mv_parse_ms($r['publishedAt'] ?? null) ?? 0) > ($now ?? mv_ms()) ? 'scheduled' : 'published';
}

/** Opens by its own address right now. */
function mv_content_open(array $r): bool
{
    return in_array(mv_content_state($r), ['published', 'hidden'], true);
}

/**
 * Slides, banners and announcements visitors may have: not drafts, not those of a draft or paused offer, and only inside
 * their own dates and the offer's (src/lib/offers.ts placementState, the same rule). The internal name is for staff only.
 */
function mv_public_placements(array $placements, array $offers): array
{
    $now = mv_ms();
    $live = array_filter($placements, fn($p) => ($t = mv_placement_from($p, $offers)) !== null && $t <= $now && !mv_placement_over($p, $offers, $now));
    return array_values(array_map(function ($p) {
        unset($p['name']);
        return $p;
    }, $live));
}

/** The offer a placement belongs to: null = none, false = one that is not running (draft, paused, deleted). */
function mv_placement_offer(array $p, array $offers): array|false|null
{
    if (empty($p['offerId'])) return null;
    foreach ($offers as $o) if (($o['id'] ?? '') === $p['offerId']) return in_array($o['status'] ?? 'draft', ['draft', 'paused'], true) ? false : $o;
    return false;
}

/** From when a placement is shown (ms, 0 = always); null = never as things stand. */
function mv_placement_from(array $p, array $offers): ?int
{
    $o = mv_placement_offer($p, $offers);
    if (($p['status'] ?? 'draft') === 'draft' || $o === false) return null;
    return max(mv_parse_ms($p['startsAt'] ?? null) ?? 0, mv_parse_ms($o['startsAt'] ?? null) ?? 0);
}

function mv_placement_over(array $p, array $offers, int $now): bool
{
    $o = mv_placement_offer($p, $offers) ?: [];
    foreach ([$p['endsAt'] ?? null, $o['endsAt'] ?? null] as $end) if (($t = mv_parse_ms($end)) !== null && $t <= $now) return true;
    return false;
}

/** When the public copy changes by itself: the next scheduled page, article, slide, banner or offer comes out, or an offer ends (ms); 0 = nothing is due. */
function mv_next_publish(): int
{
    $next = 0;
    $offers = mv_docs('offers');
    foreach ($offers as $o) {
        if (!in_array(mv_offer_state($o), ['scheduled', 'active'], true)) continue;
        // (from its end on, its code is no longer advertised)
        foreach ([$o['startsAt'] ?? null, $o['endsAt'] ?? null] as $iso) {
            $t = mv_parse_ms($iso);
            if ($t !== null && $t > mv_ms() && ($next === 0 || $t < $next)) $next = $t;
        }
    }
    foreach (mv_docs('placements') as $p) {
        $t = mv_placement_from($p, $offers);
        if ($t !== null && $t > mv_ms() && !mv_placement_over($p, $offers, $t) && ($next === 0 || $t < $next)) $next = $t;
    }
    foreach (['pages', 'posts'] as $col) {
        foreach (mv_docs($col) as $r) {
            if (mv_content_state($r) !== 'scheduled') continue;
            $t = (int) mv_parse_ms($r['publishedAt']);
            if ($next === 0 || $t < $next) $next = $t;
        }
    }
    return $next;
}

/** Photo texts written in the media library (src/lib/mediaAlt.ts writtenAlt): a file's own name describes nothing. */
function mv_public_alts(array $media): array
{
    $words = fn(string $s) => trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', preg_replace('/\.[a-z0-9]{2,5}$/', '', mb_strtolower($s)) ?? '') ?? '');
    $out = [];
    foreach ($media as $m) {
        $alt = trim((string) ($m['alt'] ?? ''));
        $file = $words((string) ($m['name'] ?? ''));
        if ($alt === '' || in_array($words($alt), [$file, preg_replace('/ \d$/', '', $file)], true)) continue;
        $out[] = ['id' => (string) ($m['id'] ?? ''), 'name' => (string) ($m['name'] ?? ''), 'url' => (string) ($m['url'] ?? ''), 'alt' => $alt];
    }
    return $out;
}

/** Blocks of the home page that other pages show as well, also while the block is switched off on "/" (useHomeData(), Contact.tsx, PostPage.tsx). */
const MV_SHARED_BLOCKS = ['stats', 'process', 'projects', 'services', 'faq', 'cta'];

/** What every visitor gets. $staff: the same copy for roles without a view of a list (mv_public_index), with the names their screens show. */
function mv_public_build(bool $staff = false): array
{
    $offers = mv_docs('offers');
    $discounts = mv_docs('discounts');
    $services = mv_docs('services');
    $team = mv_public_staff(mv_docs('staff'));
    $settings = mv_single('settings');
    $out = [
        'version' => mv_single('version'),
        'seededAt' => mv_single('seededAt'),
        'settings' => is_array($settings) ? mv_public_settings($settings) : null,
        'categories' => mv_docs('categories'),
        'products' => array_values(array_map('mv_public_product', array_filter(mv_docs('products'), 'mv_in_shop'))),
        'collections' => mv_public_collections(mv_docs('collections'), $discounts, $offers, $staff),
        'discounts' => mv_public_discounts($discounts, $offers),
        // (the slides screen shows by its offer whether a slide is on the site: staff get the coming, paused and draft ones too)
        'offers' => $staff ? array_map('mv_public_offer', $offers) : mv_public_offers($offers),
        'placements' => mv_public_placements(mv_docs('placements'), $offers),
        'pages' => array_values(array_filter(mv_docs('pages'), 'mv_content_open')),
        'posts' => array_values(array_filter(mv_docs('posts'), 'mv_content_open')),
        'projects' => mv_docs('projects'),
        // a block that is switched off stays with the staff, unless another page shows its contents
        'home' => array_values(array_filter((array) mv_single('home', []), fn($s) => ($s['enabled'] ?? true) || in_array($s['type'] ?? '', MV_SHARED_BLOCKS, true))),
        'menus' => mv_docs('menus'),
        'services' => $services,
        'staff' => $staff ? $team : mv_bookable_staff($team, $services),
        'bookings' => mv_public_bookings(mv_docs('bookings')),
    ];
    // texts of photos: only of those that are in the copy itself (a picture for a coming campaign is nobody's business yet)
    $alts = mv_public_alts(mv_docs('media'));
    $all = $alts ? mv_json($out) : '';
    $out['media'] = array_values(array_filter($alts, fn($m) => $m['url'] !== '' && str_contains($all, substr(mv_json($m['url']), 1, -1))));
    return $out;
}

/** The same copy by collection and id: what staff get of the lists their role has no view of (built once per request). */
function mv_public_index(): array
{
    static $index = null;
    if ($index !== null) return $index;
    $index = [];
    foreach (mv_public_build(true) as $col => $docs) {
        if (!isset(mv_collections()[$col])) continue;
        $index[$col] = [];
        foreach ((array) $docs as $d) if (is_array($d) && isset($d['id'])) $index[$col][(string) $d['id']] = $d;
    }
    return $index;
}

/**
 * GET public — cached per data revision; browsers revalidate with the ETag (304 when nothing changed). The copy and its
 * tag also carry the time the next scheduled page, article, banner or offer comes out: from then on both are out of date.
 * They carry the age of this file too: after an update of the code nobody is served the copy the old code made.
 */
function mv_route_public(): never
{
    $rev = mv_rev();
    $now = mv_ms();
    $made = $rev . '-' . (int) @filemtime(__FILE__);
    $tag = '"p' . $made . '-' . MV_API_VERSION . '-';
    $etag = trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));
    if (preg_match('/^' . preg_quote($tag, '/') . '(\d{1,15})"$/', $etag, $m) && ((int) $m[1] === 0 || $now < (int) $m[1])) {
        http_response_code(304);
        mv_headers_common();
        header("ETag: $etag");
        header('Cache-Control: no-cache');
        exit;
    }
    $dir = mv_data_dir() . '/cache';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $json = '';
    $next = 0;
    foreach (glob("$dir/public-$made-*.json") ?: [] as $file) {
        $next = (int) substr(basename($file, '.json'), strlen("public-$made-"));
        if ($next === 0 || $now < $next) $json = (string) file_get_contents($file);
        if ($json !== '') break;
    }
    if ($json === '') {
        $next = mv_next_publish();
        $file = "$dir/public-$made-$next.json";
        $json = mv_json(['ok' => true, 'rev' => $rev, 'ready' => mv_single('settings') !== null] + mv_public_build());
        @file_put_contents("$file.tmp", $json);
        @rename("$file.tmp", $file);
        foreach (glob("$dir/public-*.json") ?: [] as $old) if ($old !== $file) @unlink($old);
    }
    $etag = $tag . $next . '"';
    http_response_code(200);
    mv_headers_common();
    header('Content-Type: application/json; charset=utf-8');
    header("ETag: $etag");
    header('Cache-Control: no-cache');
    if (extension_loaded('zlib') && !ini_get('zlib.output_compression') && str_contains((string) ($_SERVER['HTTP_ACCEPT_ENCODING'] ?? ''), 'gzip')) {
        header('Content-Encoding: gzip');
        header('Vary: Accept-Encoding');
        echo gzencode($json, 6);
    } else {
        echo $json;
    }
    exit;
}

/* ------------------------------------------------------------------ */
/* Staff snapshot & change feed                                        */
/* ------------------------------------------------------------------ */

/** Single values every role gets: the shared settings, the live homepage and the data version (drafts and customer links are not among them). */
const MV_SHARED_SINGLES = ['settings', 'home', 'seededAt', 'version'];

/** What a role may read of a document: the whole of it, a reduced copy, or null (see mv_reads). */
function mv_staff_doc(array $user, string $col, string $id, $data)
{
    $role = (string) $user['role'];
    if ($col === MV_SINGLE) return mv_reads_whole($role, $col, $id) ? $data : null;
    if (!is_array($data)) return $data;
    if ($col === 'audit') return mv_can($role, MV_AUDIT_MODULES[$data['object'] ?? ''] ?? 'settings') ? $data : null;
    $reads = mv_reads($role, $col);
    if ($reads === 'copy') return $col === 'orders' ? mv_order_copy($role, $data) : (mv_public_index()[$col][$id] ?? null);
    if ($reads === '') return null;
    if ($col === 'products' && !mv_can($role, 'products', 'viewCost')) return mv_strip_cost($data);
    if ($col === 'purchaseOrders' && !mv_can($role, 'purchasing', 'viewCost')) $data['lines'] = array_map('mv_strip_cost', $data['lines'] ?? []);
    return $data;
}

/**
 * An order for roles that may not open orders. Who sees customers gets who ordered, when and for how much; who sees
 * reports gets the lines and amounts. Never: the customer's note (prescriptions), staff notes, the order's history.
 * 'reduced' marks the copy: it can never be written back over the whole order (mv_route_sync).
 */
function mv_order_copy(string $role, array $o): array
{
    $pick = fn($a, array $keys) => array_intersect_key(is_array($a) ? $a : [], array_flip($keys));
    $c = is_array($o['customer'] ?? null) ? $o['customer'] : [];
    $lines = array_values(array_filter((array) ($o['items'] ?? []), 'is_array'));
    $out = $pick($o, ['id', 'number', 'createdAt', 'status', 'lang', 'draftId', 'tags', 'demo', 'subtotal', 'installationTotal', 'discount', 'shipping', 'shippingBeforeDiscount', 'total', 'vat']);
    $out['delivery'] = $pick($o['delivery'] ?? null, ['method', 'fee']);
    $out['payment'] = $pick($o['payment'] ?? null, ['method', 'status', 'refunded', 'authorized', 'failed']);
    $out['refunds'] = array_map(fn($r) => $pick($r, ['id', 'at', 'amount', 'lineIds']), array_values((array) ($o['refunds'] ?? [])));
    $out['timeline'] = [];
    $out['seen'] = true;
    $out['reduced'] = true;
    if (mv_can($role, 'analytics')) {
        $out['items'] = $lines;
        if (isset($o['stockTaken'])) $out['stockTaken'] = (object) $o['stockTaken']; // (missing = not recorded, not "nothing")
        $out['discounts'] = array_values((array) ($o['discounts'] ?? []));
        if (isset($o['fulfillment'])) $out['fulfillment'] = $pick($o['fulfillment'], ['shippedAt', 'deliveredAt', 'partial', 'shipments']);
    } else {
        // the customer screen counts the lines; what was bought is not its business
        $out['items'] = array_map(fn($l) => ['productId' => '', 'sku' => '', 'name' => '', 'image' => '', 'unit' => 'kom', 'qty' => 1, 'options' => '', 'unitPrice' => 0, 'installation' => false, 'installationPrice' => 0, 'lineTotal' => 0], $lines);
    }
    if (mv_can($role, 'customers')) {
        $out['customer'] = $pick($c, ['firstName', 'lastName', 'email', 'phone', 'city', 'address', 'company', 'pib', 'marketing']);
    } else {
        // reports still tell a returning customer from a new one: the same person gives the same code, nothing more
        $who = mb_strtolower(trim((string) (($c['email'] ?? '') ?: (($c['phone'] ?? '') ?: trim(($c['firstName'] ?? '') . ' ' . ($c['lastName'] ?? ''))))));
        $out['customer'] = ['firstName' => '', 'lastName' => '', 'email' => substr(hash_hmac('sha256', $who, mv_secret('order-copy')), 0, 12), 'phone' => '', 'city' => (string) ($c['city'] ?? ''), 'address' => ''];
    }
    return $out;
}

/** GET admin/snapshot — every document the role may read, with its revision and list position. */
function mv_route_snapshot(array $user): never
{
    $pdo = mv_db();
    $rev = mv_rev();
    $lists = [];
    $singles = [];
    $q = $pdo->query('SELECT col, id, data, rev, pos FROM docs WHERE deleted = 0 ORDER BY col, pos, id');
    foreach ($q as $r) {
        $data = mv_staff_doc($user, (string) $r['col'], (string) $r['id'], mv_jd((string) $r['data']));
        if ($data === null) continue;
        if ($r['col'] === MV_SINGLE) $singles[$r['id']] = [(int) $r['rev'], $data];
        else $lists[$r['col']][] = [(string) $r['id'], (int) $r['rev'], (float) $r['pos'], $data];
    }
    mv_out(['ok' => true, 'user' => (string) $user['id'], 'rev' => $rev, 'lists' => (object) $lists, 'singles' => (object) $singles]);
}

/** GET admin/changes?since=N — documents the role may read, written after revision N (deleted ones flagged). */
function mv_route_changes(array $user): never
{
    $since = max(0, (int) ($_GET['since'] ?? 0));
    $q = mv_db()->prepare('SELECT col, id, data, rev, pos, deleted FROM docs WHERE rev > ? ORDER BY rev LIMIT 1001');
    $q->execute([$since]);
    $rows = $q->fetchAll();
    $more = count($rows) > 1000;
    if ($more) array_pop($rows);
    $out = [];
    foreach ($rows as $r) {
        $col = (string) $r['col'];
        $gone = (bool) (int) $r['deleted'];
        $data = $gone ? null : mv_staff_doc($user, $col, (string) $r['id'], mv_jd((string) $r['data']));
        $reads = $col === MV_SINGLE ? 'all' : mv_reads((string) $user['role'], $col);
        // not for this role: left out. A copy that is no longer public is flagged as gone.
        if ($reads === '' || ($reads === 'all' && $data === null && !$gone)) continue;
        $out[] = [$col, (string) $r['id'], (int) $r['rev'], (float) $r['pos'], $data === null ? 1 : 0, $data];
    }
    $last = $rows ? (int) end($rows)['rev'] : max($since, mv_rev());
    // the role: a page that was loaded under another one holds other copies, and loads everything anew
    mv_out(['ok' => true, 'user' => (string) $user['id'], 'role' => (string) $user['role'], 'rev' => $more ? $last : max($last, mv_rev()), 'more' => $more, 'docs' => $out]);
}

/* ------------------------------------------------------------------ */
/* Sync: staff browsers send what they changed                         */
/* ------------------------------------------------------------------ */

/** Arrays whose entries only ever get added (order history, notes): concurrent additions are kept from both sides. */
const MV_APPEND_KEYS = ['timeline', 'notes', 'history', 'events'];

/** Fields that hold several independent settings (as in src/admin/components/edits.ts), merged one by one; so are the languages of a text. */
const MV_GROUP_KEYS = ['theme', 'ext', 'seo', 'booking', 'payments', 'languages', 'checkout', 'privacy', 'combines', 'customer'];

/** Documents whose lists belong to the sums written beside them (an order's lines, its refunds): such a list is taken as a whole. */
const MV_SUM_COLS = ['orders', 'drafts', 'returns', 'quotes', 'purchaseOrders'];
/** So do a product's options, its combinations and their numbers, which add up to its stock. */
const MV_WHOLE_LISTS = ['options', 'variants'];

/** A value as text to compare it by (plain() of edits.ts): key order, empty groups and 10 against 10.0 make no difference; null = nothing there. */
function mv_plain($v): ?string
{
    if ($v instanceof ArrayObject) return null;
    if (is_float($v) && floor($v) === $v && abs($v) < 1e15) $v = (int) $v;
    if (!is_array($v)) return mv_json($v);
    if (array_is_list($v)) return '[' . implode(',', array_map(fn($x) => mv_plain($x) ?? 'null', $v)) . ']';
    ksort($v, SORT_STRING);
    $parts = [];
    foreach ($v as $k => $x) if (($p = mv_plain($x)) !== null) $parts[] = mv_json((string) $k) . ':' . $p;
    return $parts ? '{' . implode(',', $parts) . '}' : null;
}

/** Nothing entered: missing, empty, or a text without a word in any language (a form writes those where nothing was). */
function mv_blank($v): bool
{
    return $v === null || $v === '' || $v instanceof ArrayObject || (is_array($v) && isset($v['sq'], $v['en']) && !array_filter($v, fn($x) => $x !== '' && $x !== null));
}

/** A group that is not there yet counts as an empty one; null = not a group. */
function mv_group($v): ?array
{
    if ($v === null || $v instanceof ArrayObject) return [];
    return is_array($v) && $v && !array_is_list($v) ? $v : null;
}

/** [id => entry] of a list of ids / words, or of items with an id (or one line per product); null = no such list. */
function mv_keyed($v): ?array
{
    if (!is_array($v) || !array_is_list($v)) return null;
    $out = [];
    foreach ($v as $x) {
        $k = is_array($x) ? $x['id'] ?? $x['productId'] ?? null : $x;
        if (!is_string($k) || isset($out["=$k"])) return null;
        $out["=$k"] = $x;
    }
    return $out;
}

/** Such a list entry by entry: [merged list, both changed the same entry]. */
function mv_merge_list(array $base, array $mine, array $theirs): array
{
    $out = [];
    $clash = false;
    foreach ($mine as $k => $x) {
        $b = $base[$k] ?? null;
        $untouched = $b !== null && mv_plain($x) === mv_plain($b);
        if (!isset($theirs[$k])) {
            if (!$untouched) $out[] = $x; // added or changed here; an untouched one was removed by the other person
        } elseif ($untouched || mv_plain($x) === mv_plain($theirs[$k])) {
            $out[] = $theirs[$k];
        } elseif (is_array($x) && is_array($b) && is_array($theirs[$k])) {
            [$out[], $inner] = mv_merge($b, $x, $theirs[$k]);
            if ($inner) $clash = true;
        } else {
            $out[] = $x;
            $clash = true;
        }
    }
    foreach ($theirs as $k => $x) if (!isset($base[$k]) && !isset($mine[$k])) $out[] = $x;
    return [$out, $clash];
}

/**
 * Three-way merge of top-level fields, as merge() in src/admin/components/edits.ts does it on the page: what this editor
 * changed wins, what someone else changed meanwhile is kept. $lists: also lists entry by entry (apart from the ones
 * above); $inner: inside a group.
 * Returns [merged, list of fields both changed].
 */
function mv_merge(?array $base, ?array $mine, ?array $theirs, bool $lists = true, bool $inner = false): array
{
    if ($mine === null) return [null, []];
    if ($theirs === null || $base === null) return [$mine, []];
    $out = $theirs;
    $clash = [];
    $same = fn($x, $y) => mv_plain($x) === mv_plain($y) || ($inner && mv_blank($x) && mv_blank($y));
    $none = new ArrayObject(); // stands for a field that is not there
    foreach (array_unique(array_merge(array_keys($base), array_keys($mine), array_keys($theirs))) as $k) {
        $b = array_key_exists($k, $base) ? $base[$k] : $none;
        $m = array_key_exists($k, $mine) ? $mine[$k] : $none;
        $t = array_key_exists($k, $theirs) ? $theirs[$k] : $none;
        if ($same($m, $b)) continue; // I did not touch it: keep theirs
        if (!$same($t, $b) && !$same($t, $m)) {
            if (in_array($k, MV_APPEND_KEYS, true) && is_array($mine[$k] ?? null) && is_array($theirs[$k] ?? null)) {
                $seen = [];
                $union = [];
                foreach (array_merge($mine[$k], $theirs[$k]) as $e) {
                    $j = mv_json($e);
                    if (isset($seen[$j])) continue;
                    $seen[$j] = true;
                    $union[] = $e;
                }
                $out[$k] = $union;
                continue;
            }
            $text = is_array($m) && isset($m['sq'], $m['en']) && !($t === $none && $b !== $none); // (a text the other person took away: mine stays whole)
            if (($text || in_array($k, MV_GROUP_KEYS, true)) && ($gb = mv_group($b)) !== null && ($gm = mv_group($m)) !== null && ($gt = mv_group($t)) !== null) {
                [$group, $hit] = mv_merge($gb, $gm, $gt, $lists, true);
                if ($group || $m !== $none) $out[$k] = $group ?: new ArrayObject();
                else unset($out[$k]);
                if ($hit) $clash[] = $k;
                continue;
            }
            if ($lists && !in_array($k, MV_WHOLE_LISTS, true) && ($lb = mv_keyed($b)) !== null && ($lm = mv_keyed($m)) !== null && ($lt = mv_keyed($t)) !== null) {
                [$out[$k], $hit] = mv_merge_list($lb, $lm, $lt);
                if ($hit) $clash[] = $k;
                continue;
            }
            if ($k !== 'updatedAt') $clash[] = $k; // the save time differs on every save: no clash of its own
        }
        if (array_key_exists($k, $mine)) $out[$k] = $mine[$k];
        else unset($out[$k]);
    }
    return [$out, $clash];
}

function mv_raw_doc(string $col, string $id): ?array
{
    $q = mv_db()->prepare('SELECT data, rev, deleted FROM docs WHERE col = ? AND id = ?');
    $q->execute([$col, $id]);
    $r = $q->fetch();
    if (!$r) return null;
    return ['data' => (int) $r['deleted'] ? null : mv_jd((string) $r['data']), 'rev' => (int) $r['rev']];
}

/** Does this role get the whole of such a document, not a reduced copy or nothing (mv_staff_doc)? */
function mv_reads_whole(string $role, string $col, string $id): bool
{
    if ($col === MV_SINGLE) return in_array($id, MV_SHARED_SINGLES, true) || mv_can($role, mv_singles()[$id] ?? '');
    return mv_reads($role, $col) === 'all';
}

/**
 * POST admin/sync — {ops: [{col, id, base, prev?, data|null, pos?}], role?}; singles use col "$" and the key as id. role:
 * the one the page was loaded for. What that role had only in part cannot be written back over the whole.
 */
function mv_route_sync(array $user): never
{
    $body = mv_body();
    $ops = $body['ops'] ?? null;
    if (!is_array($ops) || count($ops) > 500) mv_fail(422, 'ops_invalid');
    $role = (string) $user['role'];
    $had = is_string($body['role'] ?? null) ? $body['role'] : $role;
    $by = (string) ($user['staff_id'] ?: $user['id']);
    // the log names the signed-in person: their team entry, else the account's own name (src/store/db.ts actorId)
    $who = (string) ($user['staff_id'] ?: $user['name']);
    $cols = mv_collections();
    $results = mv_tx(function () use ($ops, $role, $had, $by, $who, $cols, $user) {
        $res = [];
        foreach ($ops as $op) {
            $col = is_string($op['col'] ?? null) ? $op['col'] : '';
            $id = is_string($op['id'] ?? null) ? $op['id'] : '';
            $data = $op['data'] ?? null;
            if ($id === '' || strlen($id) > 160 || ($data !== null && !is_array($data) && $col !== MV_SINGLE)) {
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => 'invalid'];
                continue;
            }
            $single = $col === MV_SINGLE;
            if (!$single && !isset($cols[$col])) {
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => 'unknown_collection'];
                continue;
            }
            if ($single && !isset(mv_singles()[$id])) {
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => 'unknown_single'];
                continue;
            }
            $cur = mv_raw_doc($col, $id);
            $curData = $cur['data'] ?? null;
            $base = (int) ($op['base'] ?? 0);
            // append-only logs: new entries only; the browser trimming its copy is not a delete
            if (!$single && isset($cols[$col]['append'])) {
                if ($data === null || $cur !== null) {
                    $res[] = ['col' => $col, 'id' => $id, 'status' => 'ignored'];
                    continue;
                }
                $data[$cols[$col]['id']] = $id;
                $data[$col === 'audit' ? 'actor' : 'by'] = $who;
                mv_append($col, $data, $by, (int) $cols[$col]['append']);
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'ok', 'rev' => mv_rev()];
                continue;
            }
            // a page that only had a reduced copy (its role was another one when it was loaded): the whole of it goes back instead
            if ($cur !== null && (($had !== $role && !mv_reads_whole($had, $col, $id)) || ($col === 'orders' && (!empty($data['reduced']) || !empty($op['prev']['reduced']))))) {
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => 'reduced', 'rev' => $cur['rev'] ?? 0, 'data' => mv_staff_doc($user, $col, $id, $curData)];
                continue;
            }
            // concurrent edit: merge field by field against the version this editor started from
            $clash = [];
            $merged = $data;
            if ($cur !== null && $cur['rev'] !== $base) {
                $prev = is_array($op['prev'] ?? null) ? $op['prev'] : null;
                if (!$single || $id === 'settings') [$merged, $clash] = mv_merge($prev, is_array($data) ? $data : null, is_array($curData) ? $curData : null, !in_array($col, MV_SUM_COLS, true));
                // the other singles (home page and its draft…) are saved whole: say so when somebody else's version goes
                elseif ($prev !== null && mv_json($curData) !== mv_json($prev) && mv_json($curData) !== mv_json($data)) $clash = [$id];
            }
            // who never saw the purchase cost keeps it as it is: a role without that right, or a page loaded under such a role
            $costBlind = !mv_can($role, 'products', 'viewCost') || (is_array($op['prev'] ?? null) && !array_key_exists('cost', $op['prev']) && !array_key_exists('cost', (array) $merged));
            if ($col === 'products' && $costBlind && is_array($merged) && is_array($curData) && array_key_exists('cost', $curData)) {
                $merged['cost'] = $curData['cost'];
            }
            $problem = $single ? mv_single_problem($role, $id, $curData, $merged) : mv_write_problem($role, $col, is_array($curData) ? $curData : null, is_array($merged) ? $merged : null);
            if ($problem === '' && !$single) $problem = mv_guard_doc($col, $id, is_array($curData) ? $curData : null, is_array($merged) ? $merged : null, $user);
            if ($problem !== '') {
                $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => $problem, 'rev' => $cur['rev'] ?? 0, 'data' => mv_staff_doc($user, $col, $id, $curData)];
                continue;
            }
            if (!$single && is_array($merged)) {
                $idKey = (string) $cols[$col]['id'];
                if ($idKey !== '') $merged[$idKey] = $id;
                if (strlen(mv_json($merged)) > 2 * 1024 * 1024) {
                    $res[] = ['col' => $col, 'id' => $id, 'status' => 'rejected', 'reason' => 'too_large', 'rev' => $cur['rev'] ?? 0, 'data' => mv_staff_doc($user, $col, $id, $curData)];
                    continue;
                }
            }
            $rewritten = false;
            if ($col === 'orders' && $cur === null && is_array($merged)) [$merged, $rewritten] = mv_unique_order_number($merged);
            $pos = isset($op['pos']) && is_numeric($op['pos']) ? (float) $op['pos'] : null;
            $rev = mv_put($col, $id, $merged, $by, $single ? 0.0 : $pos);
            if ($col === 'staff') mv_mirror_staff($id, is_array($merged) ? $merged : null, (string) $user['id']);
            // what this editor gets back is their own view of the document (no purchase cost for cost-blind roles)
            $view = mv_staff_doc($user, $col, $id, $merged);
            $differs = $rewritten || mv_json($view) !== mv_json($data);
            $out = ['col' => $col, 'id' => $id, 'status' => $clash || $differs ? 'merged' : 'ok', 'rev' => $rev];
            if ($clash) $out['clash'] = $clash;
            if ($clash || $differs) $out['data'] = $view;
            $res[] = $out;
        }
        return $res;
    });
    mv_out(['ok' => true, 'results' => $results]);
}

/** Rules that hold whoever writes: the shop always keeps a signed-in owner; order numbers stay unique. */
function mv_guard_doc(string $col, string $id, ?array $old, ?array $new, array $user): string
{
    if ($col === 'staff') {
        $q = mv_db()->prepare('SELECT id FROM users WHERE staff_id = ? AND role = ? AND active = 1');
        $q->execute([$id, 'owner']);
        $linkedOwner = $q->fetchColumn();
        if ($linkedOwner && ($new === null || ($new['role'] ?? '') !== 'owner') && mv_owner_count((string) $linkedOwner) === 0) return 'last_owner';
    }
    return '';
}

/** A staff member's role in the CMS team list is the role of their sign-in account. */
function mv_mirror_staff(string $staffId, ?array $staff, string $by): void
{
    if ($staff === null) return;
    $role = (string) ($staff['role'] ?? '');
    if (!in_array($role, MV_ROLES, true)) return;
    $q = mv_db()->prepare('SELECT * FROM users WHERE staff_id = ?');
    $q->execute([$staffId]);
    foreach ($q->fetchAll() as $u) {
        if ($u['role'] === $role) continue;
        mv_db()->prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?')->execute([$role, mv_iso(), $u['id']]);
        mv_auth_log('role_changed', $u, '', "{$u['role']} → $role (team list)", $by);
    }
}

/** Two staff browsers may number new orders the same way at once: the later one gets the next free number. */
function mv_unique_order_number(array $order): array
{
    $num = (string) ($order['number'] ?? '');
    if ($num === '' || !mv_order_number_taken($num)) return [$order, false];
    if (!preg_match('/^(.*?)(\d+)$/', $num, $m)) return [$order, false];
    $n = (int) $m[2];
    do $n++; while (mv_order_number_taken($m[1] . $n));
    $order['number'] = $m[1] . $n;
    return [$order, true];
}

/** Is an order number in use? (Stored JSON is always written by this API, so the field's text form is predictable.) */
function mv_order_number_taken(string $num): bool
{
    $needle = '%' . strtr(substr(mv_json(['number' => $num]), 1, -1), ['\\' => '\\\\', '%' => '\\%', '_' => '\\_']) . '%';
    $q = mv_db()->prepare("SELECT COUNT(*) FROM docs WHERE col = 'orders' AND deleted = 0 AND data LIKE ? ESCAPE '\\'");
    $q->execute([$needle]);
    return (int) $q->fetchColumn() > 0;
}

/* ------------------------------------------------------------------ */
/* Backup export & first import                                        */
/* ------------------------------------------------------------------ */

function mv_docs_empty(): bool
{
    return (int) mv_db()->query('SELECT COUNT(*) FROM docs WHERE deleted = 0')->fetchColumn() === 0;
}

/**
 * POST admin/import (owner) — {mode: 'init'|'replace', confirm?: 'REPLACE', lists: {col: [items]}, singles: {key: value},
 * crm?: {profiles, manual, merges, dismissed}}. 'init' fills an empty shop (first setup); 'replace' restores a backup.
 */
function mv_route_import(array $user): never
{
    if ($user['role'] !== 'owner') mv_fail(403, 'forbidden');
    $b = mv_body((int) mv_config()['import_max']);
    $mode = (string) ($b['mode'] ?? 'init');
    if ($mode === 'init' && !mv_docs_empty()) mv_fail(409, 'not_empty');
    if ($mode === 'replace' && ($b['confirm'] ?? '') !== 'REPLACE') mv_fail(422, 'confirm_needed');
    if (!in_array($mode, ['init', 'replace'], true)) mv_fail(422, 'mode_invalid');
    $lists = is_array($b['lists'] ?? null) ? $b['lists'] : [];
    $singles = is_array($b['singles'] ?? null) ? $b['singles'] : [];
    $crm = is_array($b['crm'] ?? null) ? $b['crm'] : [];
    $by = (string) ($user['staff_id'] ?: $user['id']);
    $cols = mv_collections();
    $count = mv_tx(function () use ($mode, $lists, $singles, $crm, $by, $cols) {
        $pdo = mv_db();
        if ($mode === 'replace') {
            $rev = mv_next_rev();
            $pdo->prepare("UPDATE docs SET deleted = 1, data = 'null', rev = ?, updated_at = ?, updated_by = ? WHERE deleted = 0")->execute([$rev, mv_iso(), $by]);
        }
        $n = 0;
        foreach ($lists as $col => $items) {
            if (!isset($cols[$col]) || !empty($cols[$col]['map']) || !is_array($items)) continue;
            $idKey = (string) $cols[$col]['id'];
            foreach (array_values($items) as $i => $item) {
                if (!is_array($item) || !isset($item[$idKey]) || !is_string($item[$idKey])) continue;
                mv_put($col, $item[$idKey], $item, $by, (float) $i, 'import');
                $n++;
            }
        }
        foreach ($singles as $key => $value) {
            if (!isset(mv_singles()[$key])) continue;
            mv_set_single((string) $key, $value, $by);
            $n++;
        }
        foreach ((array) ($crm['profiles'] ?? []) as $key => $p) {
            if (is_string($key) && is_array($p)) {
                mv_put('crm_profiles', $key, $p, $by, 0.0, 'import');
                $n++;
            }
        }
        foreach (array_values((array) ($crm['manual'] ?? [])) as $i => $m) {
            if (is_array($m) && is_string($m['key'] ?? null)) {
                mv_put('crm_manual', $m['key'], $m, $by, (float) $i, 'import');
                $n++;
            }
        }
        if (isset($crm['merges']) && is_array($crm['merges'])) mv_set_single('crm_merges', (object) $crm['merges'], $by);
        if (isset($crm['dismissed']) && is_array($crm['dismissed'])) mv_set_single('crm_dismissed', array_values($crm['dismissed']), $by);
        return $n;
    });
    mv_link_owner_staff();
    mv_auth_log('data_import', $user, '', "$mode: $count documents");
    mv_out(['ok' => true, 'count' => $count, 'rev' => mv_rev()]);
}

/** Sign-in accounts find their team-list entry by e-mail (first setup, imports). */
function mv_link_owner_staff(): void
{
    $staff = mv_docs('staff');
    foreach (mv_db()->query("SELECT * FROM users WHERE staff_id IS NULL OR staff_id = ''")->fetchAll() as $u) {
        foreach ($staff as $m) {
            if (mb_strtolower((string) ($m['email'] ?? '')) === mb_strtolower((string) $u['email'])) {
                mv_db()->prepare('UPDATE users SET staff_id = ? WHERE id = ?')->execute([$m['id'], $u['id']]);
                break;
            }
        }
    }
}

/** GET admin/export (owner) — the whole shop as one JSON file (no password hashes or session data). */
function mv_route_export(array $user): never
{
    if ($user['role'] !== 'owner') mv_fail(403, 'forbidden');
    $pdo = mv_db();
    $lists = [];
    $singles = [];
    $crm = ['profiles' => [], 'manual' => [], 'merges' => (object) [], 'dismissed' => []];
    foreach ($pdo->query('SELECT col, id, data FROM docs WHERE deleted = 0 ORDER BY col, pos, id') as $r) {
        $v = mv_jd((string) $r['data']);
        if ($r['col'] === MV_SINGLE) {
            if ($r['id'] === 'crm_merges') $crm['merges'] = (object) ($v ?: []);
            elseif ($r['id'] === 'crm_dismissed') $crm['dismissed'] = $v ?: [];
            else $singles[$r['id']] = $v;
        } elseif ($r['col'] === 'crm_profiles') $crm['profiles'][$r['id']] = $v;
        elseif ($r['col'] === 'crm_manual') $crm['manual'][] = $v;
        else $lists[$r['col']][] = $v;
    }
    $crm['profiles'] = (object) $crm['profiles'];
    $users = $pdo->query('SELECT id, staff_id AS staffId, email, name, role, active, created_at AS createdAt, last_login_at AS lastLoginAt FROM users ORDER BY created_at')->fetchAll();
    $consent = $pdo->query('SELECT at, subject, email, phone, channel, action, source, actor, lang, wording, ref, note FROM consent_events ORDER BY id')->fetchAll();
    mv_auth_log('data_export', $user);
    $name = 'miftari-vision-backup-' . gmdate('Y-m-d-His') . '.json';
    mv_out(['ok' => true, 'kind' => 'miftari-vision-backup', 'exportedAt' => mv_iso(), 'rev' => mv_rev(), 'lists' => (object) $lists, 'singles' => (object) $singles, 'crm' => $crm, 'users' => $users, 'consent' => $consent], 200, ['Content-Disposition' => "attachment; filename=\"$name\""]);
}
