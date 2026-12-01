import { useSession } from "next-auth/react";

type PermissionAction = 'create' | 'edit' | 'delete' | 'view';
type ViewScope = 'all' | 'own' | 'none';

// Keep in sync with RESOURCE_FALLBACKS in lib/rbac.ts
const RESOURCE_FALLBACKS: Record<string, string> = {
    servicePackages: 'services',
};

export function usePermission() {
    const { data: session } = useSession();
    const permissions: any = session?.user?.permissions;

    // Resolve a resource's permission entry, applying the fallback for newer resources
    const getPermission = (resource: string): any => {
        if (!permissions) return undefined;
        if (permissions[resource] !== undefined) return permissions[resource];
        const fallback = RESOURCE_FALLBACKS[resource];
        return fallback ? permissions[fallback] : undefined;
    };

    const canView = (resource: string): boolean => {
        if (!permissions) return false;

        const permission = getPermission(resource);
        if (!permission) return false;

        // Handle boolean view permissions (e.g., dashboard, settings)
        if (typeof permission.view === 'boolean') {
            return permission.view;
        }

        // Handle string scope permissions (e.g., sales, products)
        const scope = permission.view as ViewScope;
        return scope === 'all' || scope === 'own';
    };

    const viewScope = (resource: string): ViewScope => {
        if (!permissions) return 'none';
        return getPermission(resource)?.view || 'none';
    };

    const canCreate = (resource: string): boolean => {
        if (!permissions) return false;
        return !!getPermission(resource)?.create;
    };

    const canEdit = (resource: string): boolean => {
        if (!permissions) return false;
        return !!getPermission(resource)?.edit;
    };

    const canDelete = (resource: string): boolean => {
        if (!permissions) return false;
        return !!getPermission(resource)?.delete;
    };

    // Generic check
    const hasPermission = (resource: string, action: PermissionAction): boolean => {
        if (!permissions) return false;
        if (action === 'view') return canView(resource);
        return !!getPermission(resource)?.[action];
    };

    return {
        canView,
        viewScope,
        canCreate,
        canEdit,
        canDelete,
        hasPermission,
        user: session?.user
    };
}
