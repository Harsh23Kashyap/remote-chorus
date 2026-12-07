"""Independent sign-population enumeration and KKT validation."""
from fractions import Fraction
from itertools import product
from pathlib import Path
from copy import deepcopy
import json
import hashlib
import time

ROOT = Path(__file__).resolve().parents[1]
F = Fraction

def verify(document):
    inputs = json.loads((ROOT/'inputs/cases.json').read_text())
    seal = json.loads((ROOT/'analysis/prospective-seal.json').read_text())
    assert document['input_sha256'] == seal['sha256']['inputs/cases.json']
    assert document['protocol_sha256'] == seal['sha256']['PROTOCOL.md']
    assert len(document['cases']) == len(inputs['cases']) == 162
    counts = {'cases':162,'zero_mean_cases':0,'zero_mean_underestimates':0,'oracle_strictly_better_uniform':0,'oracle_strictly_better_best_single':0,'budget_contexts':648,'independence_acceptances':0,'false_acceptances':0,'oracle_acceptances':0}
    outcomes = 0
    kkt = 0
    for spec, row in zip(inputs['cases'],document['cases']):
        assert row['id'] == spec['id']
        n = spec['devices']
        attention = [F(v,sum(spec['raw_attention_weights'])) for v in spec['raw_attention_weights']]
        assert all(v>0 for v in attention) and sum(attention)==1
        assert list(map(F,row['attention'])) == attention
        assert all(spec['owners'].count(i)==8//n for i in range(n))
        means = list(map(F,spec['residual_means']))
        scales = list(map(F,spec['residual_scales']))
        weights = list(map(F,row['oracle_weights']))
        assert len(weights)==n and min(weights)>=0 and sum(weights)==1
        assert row['oracle_support']==[i for i,w in enumerate(weights) if w]
        sums = [F(0)]*n
        squares = [[F(0) for _ in range(n)] for _ in range(n)]
        uniform_total = optimal_total = F(0)
        for signs in product([-1,1], repeat=8):
            token_errors = [attention[j]*(means[j]+scales[j]*signs[j]) for j in range(8)]
            errors = [sum((token_errors[j] for j in range(8) if spec['owners'][j]!=i),F(0)) for i in range(n)]
            pooled = sum(errors)/n
            opt = sum(w*e for w,e in zip(weights,errors))
            uniform_total += pooled*pooled
            optimal_total += opt*opt
            for i in range(n):
                sums[i] += errors[i]
                for j in range(n):
                    squares[i][j] += errors[i]*errors[j]
            outcomes += 1
        expected = [v/256 for v in sums]
        second = [[v/256 for v in r] for r in squares]
        cov = [[second[i][j]-expected[i]*expected[j] for j in range(n)] for i in range(n)]
        assert list(map(F,row['mean'])) == expected
        assert [[F(v) for v in r] for r in row['second_moment']] == second
        assert [[F(v) for v in r] for r in row['covariance']] == cov
        uniform = uniform_total/256
        oracle = optimal_total/256
        assert F(row['uniform_mse']) == uniform
        assert F(row['oracle_mse']) == oracle
        independent = (sum(expected)/n)**2+sum(cov[i][i] for i in range(n))/n**2
        naive = sum(second[i][i] for i in range(n))/n**2
        assert F(row['independent_receipt_mse']) == independent
        assert F(row['naive_one_over_n_mse']) == naive
        assert F(row['covariance_penalty']) == sum(cov[i][j] for i in range(n) for j in range(n) if i!=j)/n**2 == uniform-independent
        assert F(row['shared_independent_ratio']) == uniform/independent
        single = min(range(n),key=lambda i:second[i][i])
        assert row['best_single_device']==single and F(row['best_single_mse'])==second[single][single]
        gradient = [sum(second[i][j]*weights[j] for j in range(n)) for i in range(n)]
        for i,w in enumerate(weights):
            assert gradient[i]==oracle if w else gradient[i]>=oracle
            kkt += 1
        assert oracle<=uniform and oracle<=second[single][single]
        if spec['bias_pattern']=='zero':
            counts['zero_mean_cases'] += 1
            counts['zero_mean_underestimates'] += uniform>independent
            assert uniform == (n-1)*independent
        if n==2:
            assert uniform==independent
            assert cov[0][1]==cov[1][0]==0
        counts['oracle_strictly_better_uniform'] += oracle<uniform
        counts['oracle_strictly_better_best_single'] += oracle<second[single][single]
        assert len(row['decisions'])==4
        for saved,budget in zip(row['decisions'],inputs['mse_budgets']):
            b = F(budget)
            target = {'budget':str(b),'independence_accept':independent<=b,'uniform_actual_accept':uniform<=b,'false_accept':independent<=b<uniform,'oracle_accept':oracle<=b,'best_single_accept':second[single][single]<=b}
            assert saved==target
            counts['independence_acceptances']+=target['independence_accept']
            counts['false_acceptances']+=target['false_accept']
            counts['oracle_acceptances']+=target['oracle_accept']
    assert document['summary']==counts
    return {'sign_outcomes':outcomes,'cases':162,'kkt_coordinate_conditions':kkt,'budget_decisions':648,'exact':True}

def main():
    start=time.perf_counter()
    path=ROOT/'results/study.json'
    data=json.loads(path.read_text())
    result=verify(data)
    corruptions=[]
    for kind in ['covariance','weight','mse','decision']:
        mutant=deepcopy(data)
        row=mutant['cases'][0]
        if kind=='covariance': row['covariance'][0][0]=str(F(row['covariance'][0][0])+1)
        elif kind=='weight': row['oracle_weights'][0]=str(F(row['oracle_weights'][0])+F(1,10))
        elif kind=='mse': row['oracle_mse']=str(F(row['oracle_mse'])+1)
        else: row['decisions'][0]['false_accept']=not row['decisions'][0]['false_accept']
        try:
            verify(mutant)
        except AssertionError:
            corruptions.append({'mutation':kind,'rejected':True})
        else:
            raise AssertionError('Corruption not rejected: '+kind)
    result.update({'corruptions':corruptions,'raw_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'elapsed_seconds':time.perf_counter()-start,'method':'complete sign enumeration and simplex KKT; no runner imports'})
    (ROOT/'analysis/validation.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))

if __name__=='__main__': main()
