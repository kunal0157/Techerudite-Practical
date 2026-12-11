// Temporary storage used when MongoDB is not reachable. It offers the subset of the
// Mongoose model API that the services use, including the unique indexes.
// Data lives in this server process only and is lost on restart.
import { randomUUID } from 'node:crypto';

const duplicate = () => Object.assign(new Error('E11000 duplicate key'), { code: 11000 });

const matches = (doc, filter) =>
  Object.entries(filter).every(([key, expected]) => {
    if (expected && typeof expected === 'object') {
      const value = doc[key];
      return Object.entries(expected).every(([operator, operand]) => {
        if (operator === '$in') return operand.includes(value);
        if (operator === '$gte') return value >= operand;
        if (operator === '$lte') return value <= operand;
        if (operator === '$lt') return value < operand;
        throw new Error(`Unsupported operator ${operator}`);
      });
    }
    return doc[key] === expected;
  });

const compare = (order) => (a, b) => {
  for (const [key, direction] of Object.entries(order)) {
    if (a[key] < b[key]) return -direction;
    if (a[key] > b[key]) return direction;
  }
  return 0;
};

const query = (value) => ({
  select: () => query(value),
  sort: (order) => query([...value].sort(compare(order))),
  skip: (count) => query(value.slice(count)),
  limit: (count) => query(value.slice(0, count)),
  lean: async () => value,
});

function memoryModel(uniqueKeys) {
  const docs = [];
  return {
    async create(data) {
      await null;
      if (docs.some((doc) => uniqueKeys.every((key) => doc[key] === data[key]))) throw duplicate();
      const doc = { _id: randomUUID(), createdAt: new Date(), ...data };
      docs.push(doc);
      return doc;
    },
    find: (filter) => query(docs.filter((doc) => matches(doc, filter))),
    findOne: (filter) => query(docs.find((doc) => matches(doc, filter)) ?? null),
    findById: (id) => query(docs.find((doc) => doc._id === id) ?? null),
    countDocuments: async (filter) => docs.filter((doc) => matches(doc, filter)).length,
    exists: async (filter) => docs.some((doc) => matches(doc, filter)),
    docs,
  };
}

function memoryAvailability() {
  const model = memoryModel(['userId', 'date']);
  // Check and write happen without an await between them, so this is atomic in Node.
  model.updateOne = async ({ userId, date, windows }, { $push }) => {
    await null;
    const { start, end } = windows.$not.$elemMatch;
    const day = model.docs.find((d) => d.userId === userId && d.date === date);
    if (!day) {
      model.docs.push({ _id: randomUUID(), userId, date, windows: [$push.windows] });
    } else if (day.windows.some((w) => w.start < start.$lt && w.end > end.$gt)) {
      throw duplicate();
    } else {
      day.windows.push($push.windows);
    }
  };
  return model;
}

export const createMemoryModels = () => ({
  User: memoryModel(['email']),
  Availability: memoryAvailability(),
  BookingLink: memoryModel(['token']),
  Booking: memoryModel(['linkId', 'date', 'start']),
});
