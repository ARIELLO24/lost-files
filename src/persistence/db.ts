/** Armazenamento chave-valor mínimo sobre IndexedDB. Toda falha vira rejeição, tratada por quem chama. */
const DB = 'lost-files'
const STORE = 'kv'
let opening: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE) }
    req.onsuccess = () => { resolve(req.result) }
    req.onerror = () => { reject(req.error ?? new Error('IndexedDB indisponível')) }
    req.onblocked = () => { reject(new Error('IndexedDB bloqueado')) }
  }).catch((e: unknown) => { opening = null; throw e })
  return opening
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = op(tx.objectStore(STORE))
    tx.oncomplete = () => { resolve(req.result) }
    tx.onerror = tx.onabort = () => { reject(tx.error ?? new Error('Falha ao gravar')) }
  })
}

export type Key = 'save' | 'save-danificado' | 'settings'
export const dbGet = (key: Key): Promise<unknown> => run('readonly', (s) => s.get(key) as IDBRequest<unknown>)
export const dbSet = async (key: Key, value: unknown): Promise<void> => { await run('readwrite', (s) => s.put(value, key)) }
export const dbDelete = async (key: Key): Promise<void> => { await run('readwrite', (s) => s.delete(key)) }
