<?php
declare(strict_types=1);

/**
 * Role-based authorization map.
 *
 *  super_admin : everything, including admin user management
 *  admin       : everything except admin user management
 *  finance     : dashboard, donations, refunds, reports
 *  editor      : dashboard, website content, volunteers, messages
 */
final class Permissions
{
    public const ROLES = ['super_admin', 'admin', 'finance', 'editor'];

    private const MAP = [
        'dashboard' => ['super_admin', 'admin', 'finance', 'editor'],
        'content'   => ['super_admin', 'admin', 'editor'],
        'people'    => ['super_admin', 'admin', 'editor'],
        'donations' => ['super_admin', 'admin', 'finance'],
        'refunds'   => ['super_admin', 'admin', 'finance'],
        'reports'   => ['super_admin', 'admin', 'finance'],
        'settings'  => ['super_admin', 'admin'],
        'audit'     => ['super_admin', 'admin'],
        'users'     => ['super_admin'],
    ];

    public static function allows(string $role, string $permission): bool
    {
        return in_array($role, self::MAP[$permission] ?? [], true);
    }

    public static function forRole(string $role): array
    {
        return array_keys(array_filter(self::MAP, fn($roles) => in_array($role, $roles, true)));
    }
}
