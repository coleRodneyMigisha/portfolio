# Primes below 60, with a sieve.
limit = 60
sieve = [True] * limit
sieve[0:2] = [False, False]
for n in range(2, int(limit ** 0.5) + 1):
    if sieve[n]:
        for m in range(n * n, limit, n):
            sieve[m] = False
print([n for n, ok in enumerate(sieve) if ok])
# Try an endless loop (while True: pass) to see the 5 second stop.
