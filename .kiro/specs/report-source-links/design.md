# Design

The server builds a canonical source link from the record's WHO ID, while the browser validator currently checks only the link origin. Validate against the canonical Disease Outbreak News URL for the same ID. Keep the feed shape and existing workspace error handling.

Check a correct current ID, a different ID on the same host, an unrelated WHO page, and a correct legacy ID. Use the repository's TypeScript check scripts and keep the verification local. No AWS calls or server changes are needed.
