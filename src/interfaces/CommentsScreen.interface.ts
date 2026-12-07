export interface IComment {
    id: string;
    userId: string;
    username: string;
    avatar: string;
    premium: boolean | string;
    text: string;
    createdAt: Date | string;
    likes: number;
    likedByUserIds: string[];
    parentCommentId: string | null;
    repliesCount: number;
    replies?: IComment[];
}

export interface IReplyingUser {
    messageId: string;
    userId: string;
    username: string;
}