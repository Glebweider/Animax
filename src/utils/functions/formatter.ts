type DateInput = string | Date;

export const Formatter = {
    date(date: DateInput): string {
        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime()))
            return 'Invalid date';

        const today = new Date();
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        const startOfTarget = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()).getTime();
        const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);

        const hours = String(parsedDate.getHours()).padStart(2, '0');
        const minutes = String(parsedDate.getMinutes()).padStart(2, '0');

        if (diffDays === 0)
            return `Today, at ${hours}:${minutes}`;

        if (diffDays === 1)
            return `Yesterday, at ${hours}:${minutes}`;

        return `${String(parsedDate.getDate()).padStart(2, '0')}.${String(parsedDate.getMonth() + 1).padStart(2, '0')}.${parsedDate.getFullYear()}`;
    },

    commentDate(date: DateInput): string {
        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime()))
            return '';

        const diffMs = Math.max(0, Date.now() - parsedDate.getTime());

        const seconds = Math.floor(diffMs / 1000);
        if (seconds < 60)
            return `${seconds || 1}s`;

        const minutes = Math.floor(diffMs / 60000);
        if (minutes < 60)
            return `${minutes}m`;

        const hours = Math.floor(diffMs / 3600000);
        if (hours < 24)
            return `${hours}h`;

        const days = Math.floor(diffMs / 86400000);
        if (days <= 3)
            return `${days}d`;

        return `${String(parsedDate.getDate()).padStart(2, '0')}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}`;
    },

    time(date: DateInput): string {
        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime()))
            return '00:00';

        return `${String(parsedDate.getHours()).padStart(2, '0')}:${String(parsedDate.getMinutes()).padStart(2, '0')}`;
    },

    mmss(ms: number): string {
        const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
        const totalSeconds = Math.floor(safeMs / 1000);

        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },

    duration(ms: number): string {
        const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
        const seconds = Math.floor(safeMs / 1000);

        if (seconds === 0)
            return '0';

        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);

        const remainingMinutes = minutes % 60;

        if (hours > 0)
            return `${hours} ч. ${remainingMinutes} мин.`;

        if (minutes === 0)
            return `< 1 мин.`;

        return `${minutes} мин.`;
    },

    playerTime(ms: number): string {
        return this.mmss(ms);
    },

    views(n: number): string {
        if (!Number.isFinite(n) || n < 0) return '0';
        if (n < 1000) return String(n);

        const value = n / 1000;

        return Number.isInteger(value)
            ? `${value}k`
            : `${value.toFixed(1)}k`;
    },
};