# Tests of plain classes of the release

`src/main/java/carddemo/interest/TransactionIds.java` is copied byte for byte from
[aws-carddemo-imogen](https://github.com/mechanical-orchard/aws-carddemo-imogen) at commit
`d4c99a6dc6efaafd069ba49ae9dd89489d043b14` (Apache-2.0, Copyright 2026 Mechanical Orchard, Inc.).
It needs none of the release's private libraries, so it can be compiled and tested on its own.
`scripts/verify-upstream-copy.sh` at the repository root downloads the file again at that commit and
checks that the copy is identical.

`TransactionIdsTest` holds the class to `docs/known-differences.md`, which says that after 999,999
interest transactions "The Java keeps counting, and every id stays unique." The class does keep
counting, but the transaction record keeps the first 16 characters of the id (as the class's own
Javadoc says), so the millionth id is stored as `2022071800100000`, the 100,000th id, and the ids
from 1,000,000 to 1,000,009 all share it. Eleven ids repeat by 1,000,010.

```bash
docker run --rm -v "$PWD:/w" -w /w/upstream-tests maven:3.9-eclipse-temurin-21 mvn -B -q test
```
