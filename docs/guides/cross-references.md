# Reference another entity

Create users first, then items that point at the ids the API gave those users.

<!-- Generated from guides/cross-references.test.ts. Edit the test, not this page. -->

An item belongs to a user, but a user's id only exists once the API has created the user. `outputCapture` keeps the id from each response, and `$ref` reads it when a later entity needs it.

1. In the users entity, capture the id of each created user under the user's name.

   ```console
   $ cat users/entity.json
   {
     "name": "users",
     "dataFile": "users.csv",
     "graphqlFile": "users.graphql",
     "mapping": { "name": "user_name", "email": "user_email" },
     "outputCapture": {
       "key": "$.user_name",
       "fields": { "id": "$.createUser.id" }
     }
   }
   ```

2. In the items entity, map `createdBy` to the id captured for the item's owner.

   ```console
   $ cat items/entity.json
   {
     "name": "items",
     "dataFile": "items.csv",
     "graphqlFile": "items.graphql",
     "mapping": {
       "name": "item_name",
       "sku": "item_sku",
       "createdBy": { "$ref": "users", "key": "$.owner_name", "field": "id" }
     }
   }
   ```

   ```console
   $ cat items/items.csv
   item_name,item_sku,owner_name
   Notebook,notebook-1,Ada
   Compiler,compiler-1,Grace
   ```

3. In `config.yaml`, make items wait for users. The same file holds retry and parallelism settings.

   ```console
   $ cat config.yaml
   # Items reference the ids of created users, so users are processed first
   entityDependencies:
     items: ["users"]

   # Retry failed requests with a growing delay
   retry:
     maxAttempts: 3
     baseDelay: 1000
     exponentialBackoff: true
   ```

4. Ingest both entities. Pass the headers your API needs with `-h`.

   ```console
   $ gql-ingest -e https://your-api.com/graphql -c config.yaml -h '{"Authorization": "Bearer YOUR_TOKEN"}' users/entity.json items/entity.json
   Starting seed data generation...
   Loaded config from config.yaml
   Processing 2 dependency waves...
   Wave 1: Processing entities [users]
   Processing entity: users
   ✓ GraphQL request completed in 12ms { createUser: { id: 'user-1' } }
   📊 Progress: 1/2 (50.0%) ✓
   ✓ GraphQL request completed in 12ms { createUser: { id: 'user-2' } }
   📊 Progress: 2/2 (100.0%) ✓
   Wave 2: Processing entities [items]
   Processing entity: items
   ✓ GraphQL request completed in 12ms {
     createItem: { id: 'item-notebook-1', name: 'Notebook', sku: 'notebook-1' }
   }
   📊 Progress: 1/2 (50.0%) ✓
   ✓ GraphQL request completed in 12ms {
     createItem: { id: 'item-compiler-1', name: 'Compiler', sku: 'compiler-1' }
   }
   📊 Progress: 2/2 (100.0%) ✓

   📊 Processing Summary:
      Total Processed: 4
      ✓ Successes: 4
      ✗ Failures: 0
      Success Rate: 100.0%
      Duration: 0.01s
      Avg Request Time: 12ms

   📋 Per-Entity Breakdown:
      users: 2 total (2 ✓, 0 ✗) - 100.0% success - 0.01s
      items: 2 total (2 ✓, 0 ✗) - 100.0% success - 0.01s
   ```
