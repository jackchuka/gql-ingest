# Troubleshooting

What gql-ingest prints when a run fails, and how to fix it.

<!-- Generated from guides/troubleshooting.test.ts. Edit the test, not this page. -->

A failed run exits with code 1, so a script or a CI job stops on it. Each section below shows a failure as gql-ingest prints it.

## No entity files matched

1. A pattern that matches no file stops the run before any request.

   ```console
   $ gql-ingest -e https://your-api.com/graphql './entities/*.json'; echo "exit code: $?"
   No entity files matched the provided patterns
   exit code: 1
   ```

Pass the path of each `entity.json`, or a pattern that reaches them, such as `'./*/entity.json'`.

## Invalid headers

1. `-h` takes a JSON object, not a header line.

   ```console
   $ gql-ingest -e https://your-api.com/graphql -h 'Authorization: Bearer YOUR_TOKEN' users/entity.json; echo "exit code: $?"
   Invalid --headers: expected a JSON object such as '{"Authorization": "Bearer TOKEN"}'
   exit code: 1
   ```

Write the headers as JSON and quote the whole value: `-h '{"Authorization": "Bearer YOUR_TOKEN"}'`.

## The API rejects a row

1. A rejected row is printed with the message from the API. The other rows are still ingested, and the summary counts the failures.

   ```console
   $ gql-ingest -e https://your-api.com/graphql users/entity.json; echo "exit code: $?"
   Starting seed data generation...
   No config file provided, using defaults
   Processing 1 dependency waves...
   Wave 1: Processing entities [users]
   Processing entity: users
   ✓ GraphQL request completed in 12ms { createUser: { id: 'user-1' } }
   📊 Progress: 1/2 (50.0%) ✓
   ✗ GraphQL request failed with non-retryable error in 12ms Email is already taken
   ✗ Failed to create entity for row 2 { user_name: 'Grace', user_email: 'grace@example.com' } Email is already taken

   📊 Processing Summary:
      Total Processed: 2
      ✓ Successes: 1
      ✗ Failures: 1
      Success Rate: 50.0%
      Duration: 0.01s
      Avg Request Time: 12ms

   📋 Per-Entity Breakdown:
      users: 2 total (1 ✓, 1 ✗) - 50.0% success - 0.01s

   exit code: 1
   ```

Fix the rows that failed in the data file and run again. The rows that succeeded are sent again too, so use a mutation that tolerates that, or keep only the failed rows in the file.
