export declare class DefaultFindAllDto {
    search?: string;
    limit: number;
    offset: number;
}
export interface FindAllResult<T> {
    items: T[];
    total: number;
    limit: number;
    offset: number;
}
