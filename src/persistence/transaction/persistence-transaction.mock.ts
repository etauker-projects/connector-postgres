import sinon, { SinonStub } from 'sinon';
import { randomUUID } from 'crypto';
import { PersistenceTransaction } from './persistence-transaction';
import { IPersistenceResult } from '../model/persistence-results.interface';

export class PersistenceTransactionMock {

    static getInstance(): PersistenceTransactionMock {
        return new PersistenceTransactionMock();
    }

    private open = true;
    private queries: string[] = [];
    private results: IPersistenceResult<any>[] = [];

    public continue: SinonStub;
    public commit: SinonStub;
    public rollback: SinonStub;
    public end: SinonStub;
    public ready: SinonStub;
    public isOpen: SinonStub;
    public closeIfOpen: SinonStub;

    constructor() {
        // const closeTransaction = new Promise<void>(resolve => this.open === false && resolve());
        this.continue = sinon.stub().callsFake((query, params) => this.getNextResult(query, params));
        this.commit = sinon.stub().resolves();
        this.rollback = sinon.stub().resolves();
        this.end = sinon.stub().resolves();
        this.ready = sinon.stub().resolves();
        this.isOpen = sinon.stub().resolves(this.open);
        this.closeIfOpen = sinon.stub().resolves();

        // TODO: check if removing this breaks anything
        this.continueWithData([{ id: randomUUID(), name: 'First' }]);
    }

    // ------------------------------
    // Public methods
    // ------------------------------
    /**
     * Returns the mock as PersistenceConnector to make 
     * the stubbed properties appear real.
     */
    public realistic(): PersistenceTransaction {
        return this as any as PersistenceTransaction;
    }

    /**
     * Queues the data as a result to be returned when continue() is called.
     * Each time continue() is called, the next row from the queue is returned.
     */
    public continueWithData<T>(data: T[]): PersistenceTransactionMock {
        return this.continueWithResult<T>(0, 0, 0, data);
    }

    /**
     * Similar to continueWithData() but allows setting the desired values for inserted, updated and deleted also.
     */
    public continueWithResult<T>(
        inserted = 0, updated = 0, deleted = 0,  results: T[] = []
    ): PersistenceTransactionMock {
        const result: IPersistenceResult<T> = { inserted, updated, deleted, results };
        this.results.push(result);
        return this;
    }

    /**
     * Resets all stubbed methods.
     */
    public reset(): void {
        this.continue.reset();
        this.commit.reset();
        this.rollback.reset();
        this.end.reset();
        this.ready.reset();
    }

    private getNextResult<T=any>(query: string, params: any[]): Promise<IPersistenceResult<T>> {
        this.queries.push(query);
        const result = this.results.shift();
        if (!result) {
            let message = `PersistenceTransactionMock is depleted. Called ${ this.queries.length } times with the following queries:\n`;
            message += this.queries.map(sql => `\n--- ${ sql } ---\n`);
            throw Error(message);

        }
        return Promise.resolve(result);
    } 
}

