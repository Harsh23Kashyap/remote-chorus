"""Exact, authored value-error model; no upstream code or trained model execution."""
from fractions import Fraction as F
from itertools import combinations
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]

def solve(matrix, rhs):
    n = len(rhs)
    rows = [list(row) + [rhs[i]] for i, row in enumerate(matrix)]
    for col in range(n):
        pivot = next(i for i in range(col, n) if rows[i][col])
        rows[col], rows[pivot] = rows[pivot], rows[col]
        scale = rows[col][col]
        rows[col] = [v / scale for v in rows[col]]
        for i in range(n):
            if i != col:
                scale = rows[i][col]
                rows[i] = [a - scale * b for a, b in zip(rows[i], rows[col])]
    return [r[-1] for r in rows]

def quadratic(weights, matrix):
    return sum((weights[i]*matrix[i][j]*weights[j] for i in range(len(weights)) for j in range(len(weights))), F(0))

def optimum(matrix):
    n = len(matrix)
    best = None
    faces = 0
    for size in range(1, n+1):
        for support in combinations(range(n), size):
            z = solve([[matrix[i][j] for j in support] for i in support], [F(1)]*size)
            total = sum(z)
            active = [v/total for v in z]
            if min(active) < 0:
                continue
            w = [F(0)]*n
            for i, value in zip(support, active):
                w[i] = value
            value = quadratic(w, matrix)
            faces += 1
            if best is None or value < best[0]:
                best = value, w
    return best[0], best[1], faces

def encode(value):
    if isinstance(value, F):
        return str(value)
    if isinstance(value, list):
        return [encode(v) for v in value]
    if isinstance(value, dict):
        return {k: encode(v) for k,v in value.items()}
    return value

def main():
    seal = json.loads((ROOT/'analysis/prospective-seal.json').read_text())
    for name, expected in seal['sha256'].items():
        assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest() == expected
    inputs = json.loads((ROOT/'inputs/cases.json').read_text())
    rows = []
    for case in inputs['cases']:
        n = case['devices']
        raw = case['raw_attention_weights']
        a = [F(x,sum(raw)) for x in raw]
        mu = list(map(F,case['residual_means']))
        sigma = list(map(F,case['residual_scales']))
        design = [[a[j] if case['owners'][j] != i else F(0) for j in range(8)] for i in range(n)]
        mean = [sum((design[i][j]*mu[j] for j in range(8)), F(0)) for i in range(n)]
        cov = [[sum((design[i][j]*design[k][j]*sigma[j]**2 for j in range(8)), F(0)) for k in range(n)] for i in range(n)]
        second = [[cov[i][k]+mean[i]*mean[k] for k in range(n)] for i in range(n)]
        uniform_weights = [F(1,n)]*n
        shared = quadratic(uniform_weights,second)
        proxy = (sum(mean)/n)**2+sum(cov[i][i] for i in range(n))/n**2
        naive = sum(second[i][i] for i in range(n))/n**2
        optimal, weights, faces = optimum(second)
        single = min(range(n), key=lambda i: second[i][i])
        decisions = []
        for budget in map(F,inputs['mse_budgets']):
            decisions.append({'budget':budget,'independence_accept':proxy<=budget,'uniform_actual_accept':shared<=budget,'false_accept':proxy<=budget<shared,'oracle_accept':optimal<=budget,'best_single_accept':second[single][single]<=budget})
        rows.append(encode({'id':case['id'],'attention':a,'mean':mean,'covariance':cov,'second_moment':second,'uniform_mse':shared,'independent_receipt_mse':proxy,'naive_one_over_n_mse':naive,'covariance_penalty':shared-proxy,'shared_independent_ratio':shared/proxy,'oracle_mse':optimal,'oracle_weights':weights,'oracle_support':[i for i,v in enumerate(weights) if v],'admissible_faces':faces,'best_single_device':single,'best_single_mse':second[single][single],'decisions':decisions}))
    summary = {'cases':len(rows),'zero_mean_cases':sum(c['bias_pattern']=='zero' for c in inputs['cases']),'zero_mean_underestimates':sum(c['bias_pattern']=='zero' and F(r['uniform_mse'])>F(r['independent_receipt_mse']) for c,r in zip(inputs['cases'],rows)),'oracle_strictly_better_uniform':sum(F(r['oracle_mse'])<F(r['uniform_mse']) for r in rows),'oracle_strictly_better_best_single':sum(F(r['oracle_mse'])<F(r['best_single_mse']) for r in rows),'budget_contexts':len(rows)*len(inputs['mse_budgets']),'independence_acceptances':sum(d['independence_accept'] for r in rows for d in r['decisions']),'false_acceptances':sum(d['false_accept'] for r in rows for d in r['decisions']),'oracle_acceptances':sum(d['oracle_accept'] for r in rows for d in r['decisions'])}
    output = {'schema':'remote-chorus-results-v1','input_sha256':seal['sha256']['inputs/cases.json'],'protocol_sha256':seal['sha256']['PROTOCOL.md'],'summary':summary,'cases':rows}
    (ROOT/'results/study.json').write_text(json.dumps(output,indent=2)+'\n')
    print(json.dumps(summary,indent=2))

if __name__ == '__main__':
    main()
