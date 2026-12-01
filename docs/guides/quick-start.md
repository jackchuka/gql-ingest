# Quick start

Scaffold a configuration, add an entity and ingest its data.

<!-- Generated from guides/quick-start.test.ts. Edit the test, not this page. -->

1. Run `gql-ingest init ./my-project` to create a configuration directory, and pick a data format.

   ![The data format picker of gql-ingest init](../assets/guides/quick-start/init-format.svg)

2. Run `gql-ingest add users -p ./my-project -f json --fields "id,name,email"` to add an entity, and confirm the name of its mutation.

   ![gql-ingest add asking for the mutation name](../assets/guides/quick-start/add-mutation.svg)

3. Ingest the entity's data into your GraphQL API.

   ```console
   $ gql-ingest -e https://your-api.com/graphql ./my-project/users/entity.json
   Starting seed data generation...
   No config file provided, using defaults
   Processing 1 dependency waves...
   Wave 1: Processing entities [users]
   Processing entity: users
   ✓ GraphQL request completed in 12ms { createUsers: { id: '1' } }
   📊 Progress: 1/1 (100.0%) ✓

   📊 Processing Summary:
      Total Processed: 1
      ✓ Successes: 1
      ✗ Failures: 0
      Success Rate: 100.0%
      Duration: 0.01s
      Avg Request Time: 12ms

   📋 Per-Entity Breakdown:
      users: 1 total (1 ✓, 0 ✗) - 100.0% success - 0.01s
   ```
