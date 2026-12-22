<?php
// Miftari Vision API — what each role may change. The role matrix is generated from the CMS's own
// src/lib/permissions.ts (permissions.json), so the server enforces exactly what the CMS shows.
declare(strict_types=1);

function mv_perm_matrix(): array
{
    static $m = null;
    if (is_array($m)) return $m;
    $raw = @file_get_contents(dirname(__DIR__) . '/permissions.json');
    $j = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($j) || !isset($j['matrix'])) mv_fail(500, 'permissions_missing');
    return $m = $j;
}

/** Can $role perform $action in $module? The owner can do everything. */
function mv_can(string $role, string $module, string $action = 'view'): bool
{
    if ($role === 'owner') return true;
    $m = mv_perm_matrix()['matrix'];
    return in_array($action, $m[$role][$module] ?? [], true);
}

/**
 * Every collection the CMS stores, with the id field, the CMS module that owns it, and (for some) fields another
 * module may change as a side effect of its own work — e.g. an order lowers a product's stock, a used code counts up.
 * 'view' names further modules whose screens read the collection (see mv_reads).
 */
function mv_collections(): array
{
    $stock = [['stock', 'sold', 'incoming', 'unavailable', 'updatedAt'], ['orders', 'drafts', 'returns', 'inventory', 'purchasing']];
    return [
        'categories' => ['id' => 'id', 'module' => 'products'],
        'products' => ['id' => 'id', 'module' => 'products', 'side' => [$stock]],
        'orders' => ['id' => 'id', 'module' => 'orders', 'also' => ['drafts', 'returns']],
        'inquiries' => ['id' => 'id', 'module' => 'contacts', 'side' => [[['status', 'scheduledAt', 'seen'], ['appointments']]]],
        'coupons' => ['id' => 'id', 'module' => 'discounts'],
        'pages' => ['id' => 'id', 'module' => 'content'],
        'posts' => ['id' => 'id', 'module' => 'content'],
        'projects' => ['id' => 'id', 'module' => 'content'],
        'media' => ['id' => 'id', 'module' => 'content', 'also' => ['products', 'onlineStore', 'offers', 'collections']],
        'collections' => ['id' => 'id', 'module' => 'collections'],
        'discounts' => ['id' => 'id', 'module' => 'discounts', 'side' => [[['uses'], ['orders', 'drafts']]], 'view' => ['offers', 'analytics']],
        'offers' => ['id' => 'id', 'module' => 'offers', 'side' => [[['metrics'], ['orders', 'drafts']]], 'view' => ['discounts', 'analytics']],
        'placements' => ['id' => 'id', 'module' => 'offers', 'also' => ['onlineStore']],
        'staff' => ['id' => 'id', 'module' => 'staff'],
        'services' => ['id' => 'id', 'module' => 'appointments'],
        'bookings' => ['id' => 'id', 'module' => 'appointments'],
        'segments' => ['id' => 'id', 'module' => 'segments', 'view' => ['customers', 'discounts', 'offers', 'drafts']],
        'purchaseOrders' => ['id' => 'id', 'module' => 'purchasing', 'view' => ['inventory']],
        'drafts' => ['id' => 'id', 'module' => 'drafts'],
        'returns' => ['id' => 'id', 'module' => 'returns'],
        'quotes' => ['id' => 'id', 'module' => 'quotes'],
        'menus' => ['id' => 'id', 'module' => 'onlineStore'],
        'contentModels' => ['id' => 'id', 'module' => 'content'],
        // append-only logs: any signed-in staff member adds entries; nobody edits or deletes them
        'audit' => ['id' => 'id', 'module' => '', 'append' => 300],
        'movements' => ['id' => 'id', 'module' => '', 'append' => 500, 'view' => ['inventory', 'purchasing']],
        // CRM profiles (tags, notes, consent) and customers added by staff
        'crm_profiles' => ['id' => '', 'module' => 'customers', 'map' => true],
        'crm_manual' => ['id' => 'key', 'module' => 'customers'],
    ];
}

/** Single values (one document each) and the module that may change them. */
function mv_singles(): array
{
    return [
        'settings' => 'settings',
        'home' => 'onlineStore',
        'homeDraft' => 'onlineStore',
        'homeHistory' => 'onlineStore',
        'seededAt' => 'settings',
        'version' => 'settings',
        'crm_merges' => 'customers',
        'crm_dismissed' => 'customers',
    ];
}

/**
 * What this role may read of $col: 'all'; 'copy' = a reduced copy (orders for the customer screen and the reports, or
 * what every visitor gets of a public collection); '' = nothing. Whoever may change a field reads the whole document.
 */
function mv_reads(string $role, string $col): string
{
    $c = mv_collections()[$col] ?? null;
    if ($role === 'owner' || $col === 'audit') return 'all'; // the log is filtered entry by entry (MV_AUDIT_MODULES)
    if (!$c) return '';
    foreach (array_merge([$c['module']], $c['also'] ?? [], $c['view'] ?? [], ...array_column($c['side'] ?? [], 1)) as $m) {
        if ($m !== '' && mv_can($role, $m)) return 'all';
    }
    if ($col === 'orders') return mv_can($role, 'customers') || mv_can($role, 'analytics') ? 'copy' : '';
    return isset(mv_public_index()[$col]) ? 'copy' : '';
}

/** The module an entry of the activity log belongs to: only its readers get the entry (anything else: settings). */
const MV_AUDIT_MODULES = [
    'product' => 'products', 'order' => 'orders', 'discount' => 'discounts', 'offer' => 'offers', 'placement' => 'offers',
    'collection' => 'collections', 'home' => 'onlineStore', 'draft' => 'drafts', 'return' => 'returns',
    'purchaseOrder' => 'purchasing', 'inventory' => 'inventory', 'inquiry' => 'contacts', 'quote' => 'quotes',
    'booking' => 'appointments', 'staff' => 'staff', 'page' => 'content', 'post' => 'content', 'menu' => 'onlineStore',
    'segment' => 'segments', 'customer' => 'customers',
];

/** Settings are shared by several CMS screens: each top-level key belongs to the module whose screen edits it. */
const MV_SETTINGS_KEYS = [
    'theme' => 'onlineStore',
    'brandColor' => 'onlineStore',
    'seo' => 'onlineStore',
    'booking' => 'appointments',
    'markets' => 'markets',
    'integrations' => 'integrations',
];

/** May this role change the single value $key from $old to $new? '' when allowed. */
function mv_single_problem(string $role, string $key, $old, $new): string
{
    if ($role === 'owner') return '';
    $module = mv_singles()[$key] ?? null;
    if ($module === null) return 'unknown_single';
    if ($key === 'settings') {
        $a = is_array($old) ? $old : [];
        $b = is_array($new) ? $new : [];
        foreach (array_keys(mv_diff_keys($a, $b)) as $k) {
            $m = MV_SETTINGS_KEYS[$k] ?? 'settings';
            if (!mv_can($role, $m, 'edit')) return 'forbidden';
            // look, search texts and the maintenance switch show on the site as soon as they are saved
            if ($m === 'onlineStore' && !mv_can($role, $m, 'publish')) return 'publish_needed';
        }
        return '';
    }
    // the published homepage changes only by publishing a draft
    if ($key === 'home') return mv_can($role, 'onlineStore', 'publish') ? '' : 'publish_needed';
    return mv_can($role, $module, 'edit') ? '' : 'forbidden';
}

/** Statuses that make something live on the site: changing into one of them needs 'publish'. */
const MV_LIVE_STATUSES = ['active', 'published', 'scheduled', 'live'];

/** Money given back on an order, in any of the places it is written. */
function mv_refund_of(?array $order): string
{
    $p = $order['payment'] ?? [];
    return mv_json([(float) ($p['refunded'] ?? 0), ($p['status'] ?? '') === 'refunded', $order['refunds'] ?? []]);
}

/** Refunding, cancelling and archiving have their own right on screen (can(…, 'refund')): the same ones here. */
function mv_step_problem(string $role, string $col, ?array $old, array $new): string
{
    $was = (string) ($old['status'] ?? '');
    $is = (string) ($new['status'] ?? '');
    $need = [];
    if (in_array($col, ['orders', 'bookings'], true) && $is === 'cancelled' && $was !== $is) {
        $need[] = [$col === 'orders' ? 'orders' : 'appointments', 'cancel'];
    } elseif ($col === 'orders' && mv_refund_of($old) !== mv_refund_of($new)) {
        // cancelling a paid order gives its money back by itself: that is part of the right to cancel
        $need[] = ['orders', 'refund'];
    }
    if ($col === 'orders' && ($old['archivedAt'] ?? null) !== ($new['archivedAt'] ?? null)) $need[] = ['orders', 'archive'];
    if ($col === 'returns' && $is === 'refunded' && $was !== $is) $need[] = ['returns', 'refund'];
    if ($col === 'products' && ($is === 'archived') !== ($was === 'archived')) $need[] = ['products', 'archive'];
    foreach ($need as [$module, $action]) if (!mv_can($role, $module, $action)) return 'forbidden';
    return '';
}

/** The clock of a computer in the shop may be a little ahead of the server's (ms). */
const MV_CLOCK_SLACK = 300000;

/** Is a slide or banner on the site, or does it get there by itself? (not when its own or its offer's dates are over) */
function mv_placement_live(?array $p): bool
{
    return in_array($p['status'] ?? '', MV_LIVE_STATUSES, true) && !mv_placement_over($p, mv_docs('offers'), mv_ms() + MV_CLOCK_SLACK);
}

/** "End offer": only its end moves to now. That is the right to archive, on screen too (OfferEdit, Offers). */
function mv_ends_offer(string $col, ?array $old, ?array $new): bool
{
    if ($col !== 'offers' || !in_array($old['status'] ?? '', ['active', 'paused'], true) || ($new['status'] ?? '') !== 'active') return false;
    if (array_diff(array_keys(mv_diff_keys($old, $new)), ['status', 'endsAt'])) return false;
    $end = mv_parse_ms($new['endsAt'] ?? null);
    return $end !== null && $end <= mv_ms() + MV_CLOCK_SLACK;
}

/**
 * Does this write change what visitors see, or will see by itself? An active offer, discount, slide or banner; a lookbook
 * story or a menu is on the site as soon as it is saved. A collection's details may be edited by its team, but not
 * switched on or off.
 */
function mv_touches_live(string $col, ?array $old, ?array $new): bool
{
    return match ($col) {
        'offers', 'discounts' => in_array($old['status'] ?? '', MV_LIVE_STATUSES, true) || in_array($new['status'] ?? '', MV_LIVE_STATUSES, true),
        'placements' => mv_placement_live($old) || mv_placement_live($new),
        'pages', 'posts' => !empty($old['published']) || !empty($new['published']),
        'collections' => $new !== null && !empty($old['published']) !== !empty($new['published']),
        'projects', 'menus' => true,
        default => false,
    };
}

/**
 * May this role write $new over $old in $col? Returns '' when allowed, else the reason.
 * $old / $new are null for create / delete.
 */
function mv_write_problem(string $role, string $col, ?array $old, ?array $new): string
{
    if ($role === 'owner') return '';
    $c = mv_collections()[$col] ?? null;
    if (!$c) return 'unknown_collection';
    if (isset($c['append'])) return $old === null && $new !== null ? '' : 'append_only';
    if ($new !== null && ($step = mv_step_problem($role, $col, $old, $new)) !== '') return $step;
    if (mv_ends_offer($col, $old, $new) && mv_can($role, 'offers', 'edit') && mv_can($role, 'offers', 'archive')) return '';
    $action = $new === null ? 'delete' : 'edit';
    // deleting is the owning module's right alone (who may delete a draft order may not delete an order)
    $modules = $new === null ? [$c['module']] : array_merge([$c['module']], $c['also'] ?? []);
    foreach ($modules as $m) {
        if (!mv_can($role, $m, $action)) continue;
        // making something live (draft → active / published) needs 'publish' in the owning module
        // (a request that is 'scheduled' has an appointment: nothing of it is on the site)
        if ($new !== null && $col !== 'inquiries' && isset($new['status']) && in_array($new['status'], MV_LIVE_STATUSES, true)
            && ($old['status'] ?? null) !== $new['status'] && !mv_can($role, $m, 'publish')) {
            return 'publish_needed';
        }
        if (mv_touches_live($col, $old, $new) && !mv_can($role, $m, 'publish')) return 'publish_needed';
        return '';
    }
    // side effects of another module's work: only the listed fields may differ
    if ($old !== null && $new !== null) {
        foreach ($c['side'] ?? [] as [$fields, $via]) {
            $ok = false;
            foreach ($via as $m) if (mv_can($role, $m, 'edit')) $ok = true;
            if (!$ok) continue;
            $changed = array_keys(mv_diff_keys($old, $new));
            if (!array_diff($changed, $fields)) return '';
        }
    }
    return 'forbidden';
}

/** Top-level keys whose value differs between two documents. */
function mv_diff_keys(array $a, array $b): array
{
    $out = [];
    foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $k) {
        if (!array_key_exists($k, $a) || !array_key_exists($k, $b) || mv_json($a[$k]) !== mv_json($b[$k])) $out[$k] = true;
    }
    return $out;
}

/** Fields stripped for roles that may not see purchase costs. */
function mv_strip_cost(array $p): array
{
    unset($p['cost']);
    return $p;
}
