import { Db, MongoClient } from 'mongodb';

// Подключение к MongoDB с повторными попытками (БД может стартовать позже сервиса)
export async function connect(uri: string, dbName: string, attempts = 15): Promise<Db> {
  for (let i = 1; ; i++) {
    try {
      const client = new MongoClient(uri);
      await client.connect();
      return client.db(dbName);
    } catch (e) {
      if (i >= attempts) throw e;
      console.log(`MongoDB недоступна (попытка ${i}/${attempts}), повтор через 2 с`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}
