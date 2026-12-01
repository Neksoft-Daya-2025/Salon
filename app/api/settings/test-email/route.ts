import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { checkPermission } from '@/lib/rbac';
import { sendTestEmail, getSettings } from '@/lib/notifications';

// POST /api/settings/test-email - Send a test email to verify SMTP configuration
export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            );
        }

        // Check Permissions for settings edit
        const permissionError = await checkPermission(request, 'settings', 'edit');
        if (permissionError) return permissionError;

        const body = await request.json().catch(() => ({}));
        const settings = await getSettings();

        // Determine destination email
        const targetEmail = body.to || session.user.email || settings?.email || settings?.smtpUser;
        if (!targetEmail) {
            return NextResponse.json(
                { success: false, error: 'Please provide a recipient email address for the test.' },
                { status: 400 }
            );
        }

        const configOverrides = body.config ? {
            host: body.config.smtpHost,
            port: body.config.smtpPort ? Number(body.config.smtpPort) : undefined,
            secure: body.config.smtpSecure,
            user: body.config.smtpUser,
            pass: body.config.smtpPassword,
            from: body.config.smtpFrom,
        } : undefined;

        const result = await sendTestEmail(targetEmail, configOverrides);

        if (!result.success) {
            return NextResponse.json(
                { success: false, error: result.message },
                { status: 400 }
            );
        }

        return NextResponse.json({
            success: true,
            message: result.message,
        });
    } catch (error: any) {
        console.error('Error in test email route:', error);
        return NextResponse.json(
            { success: false, error: error?.message || 'Failed to send test email' },
            { status: 500 }
        );
    }
}

