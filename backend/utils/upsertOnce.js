/**
 * Two upserts for the same unique key can both try to insert; MongoDB lets one
 * through and rejects the other with E11000. The record exists by then, so
 * running the same upsert again finds it.
 */
const upsertOnce = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (error?.code !== 11000) throw error;
    return operation();
  }
};

module.exports = { upsertOnce };
