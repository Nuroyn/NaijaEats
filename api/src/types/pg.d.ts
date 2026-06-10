declare module "pg" {
  export type QueryResult<Row> = {
    rows: Row[];
    rowCount: number | null;
  };

  export type PoolClient = {
    query<Row = unknown>(text: string, values?: unknown[]): Promise<QueryResult<Row>>;
    release(): void;
  };

  export class Pool {
    constructor(options: { connectionString: string });
    connect(): Promise<PoolClient>;
    query<Row = unknown>(text: string, values?: unknown[]): Promise<QueryResult<Row>>;
    end(): Promise<void>;
  }
}
