"""Whole-question arithmetic rules. Exact rational evaluation throughout."""
import re
import unicodedata
from fractions import Fraction as F
from math import gcd,lcm
from math_checks import RULES as ORIGINAL

N=r'(\d+(?:\.\d+|/\d+)?)'
def clean(text):
    text=''.join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in str(text).casefold())
    text=re.sub(r'(?<![\d,])\d{1,3}(?:,\d{2})*,\d{3}(?![\d,])|\b\d{1,3}(?:,\d{3})+\b',lambda m:m[0].replace(',',''),text)
    return ' '.join(text.replace('−','-').replace('×','*').split())
def pretty(x): return str(x)
# Each formula carries the expected option unit and a worked calculation.
rules=[]
def add(topic,pattern,unit,formula,explain):
    rules.append((topic,re.compile(pattern.replace('@',N)),unit,formula,explain))
add('Percentage',r'(?:find |calculate |what is )?@(?:\s*%| percent) (?:of|of the number) @','',lambda p,x:p*x/100,'{0}/100 × {1}')
add('Percentage',r'(?:what percentage of @ is @)','%',lambda x,y:100*y/x,'100 × {1}/{0}')
add('Percentage',r'@ is what (?:percent|percentage) of @','%',lambda y,x:100*y/x,'100 × {0}/{1}')
add('Percentage',r'@ இன் @\s*% (?:என்ன|எவ்வளவு)','',lambda x,p:x*p/100,'{0} × {1}/100')
add('Simple Interest',r'a person invests (?:rs\.?\s*|₹\s*)@ at a simple interest rate of @% per annum\. what is the interest earned after @ years','₹',lambda p,r,t:p*r*t/100,'Interest = {0} × {1} × {2}/100')
add('Simple Interest',r'what is the principal amount if the simple interest is (?:rs\.?\s*|₹\s*)@ at @% interest rate for @ years','₹',lambda i,r,t:100*i/(r*t),'Principal = 100 × {0}/({1} × {2})')
add('Simple Interest',r'what principal will amount to (?:rs\.?\s*|₹\s*)@ at @% (?:si|simple interest) in @ years','₹',lambda a,r,t:a/(1+r*t/100),'Principal = {0}/(1 + {1} × {2}/100)')
add('Compound Interest',r'find the difference between compound interest and simple interest for 2 years on (?:rs\.?\s*|₹\s*)@ at @% per annum','₹',lambda p,r:p*(r/100)**2,'With annual compounding the second year earns interest on the first year’s interest: {0} × ({1}/100)²')
add('Compound Interest',r'the simple interest on a sum for 2 years is (?:rs\.?\s*|₹\s*)@ and the compound interest on the same sum at the same rate for 2 years is (?:rs\.?\s*|₹\s*)@\. find the rate per annum','%',lambda si,ci:200*(ci-si)/si,'The extra interest is earned on one year’s interest: 100 × ({1} − {0})/({0}/2)')
add('Profit and Loss',r'a shopkeeper buys (?:an item|an article) for (?:rs\.?\s*|₹\s*)?@ and sells it for (?:rs\.?\s*|₹\s*)?@[.,] what is (?:his|the) profit percentage','%',lambda c,s:100*(s-c)/c if s>=c else None,'Profit percentage = 100 × ({1} − {0})/{0}')
add('Profit and Loss',r'a shopkeeper sells a product at a @% profit\. if the cost price is (?:rs\.?\s*|₹\s*)?@,? what is the selling price','₹',lambda r,c:c*(1+r/100),'Selling price = {1} × (1 + {0}/100)')
add('Ratio and Proportion',r'the ratio of boys to girls in a school is @\s*:\s*@\. if there are @ boys, how many girls are there','',lambda a,b,n:n*b/a,'Girls = {2} × {1}/{0}')
add('Average',r'(?:find |what is |calculate )?(?:the )?(?:arithmetic mean|average) of @,\s*@(?:,?\s*and\s*|,\s*)@','',lambda a,b,c:(a+b+c)/3,'Mean = ({0} + {1} + {2})/3')
add('HCF and LCM',r'the (?:hcf|lcm) of two numbers is @ and their (?:lcm|hcf) is @[.,] what is the product of the (?:two )?numbers','',lambda a,b:a*b if a.denominator==b.denominator==1 else None,'For two positive integers, product = HCF × LCM = {0} × {1}')
add('Time and Work',r'a can do a work in @ days and b in @ days\. they work together for @ days, then a leaves\. how many more days will b take to finish the remaining work','days',lambda a,b,t:b*(1-t*(1/a+1/b)) if t*(1/a+1/b)<=1 else None,'Time for B = {1} × [1 − {2} × (1/{0} + 1/{1})]')
add('Speed, Time and Distance',r'a person travels @ km in @ hours?[.,] (?:what is (?:his |the )?(?:average )?speed|his speed is)','km/h',lambda d,t:d/t,'Average speed = distance/time = {0}/{1}')
add('Speed, Time and Distance',r'a train @ m long (?:passes|crosses) a pole in @ seconds\. what is its speed in km/h','km/h',lambda d,t:d/t*F(18,5),'Speed = {0}/{1} m/s × 18/5')
add('Ages',r'the ratio of the ages of two persons a and b is @\s*:\s*@\. if @ years ago, the ratio of their ages was @\s*:\s*@, then the present age of a is','years',lambda a,b,t,c,d:a*t*(d-c)/(a*d-b*c) if a*t*(d-c)/(a*d-b*c)>t and b*t*(d-c)/(a*d-b*c)>t else None,'Let ages be {0}k and {1}k. Solve ({0}k − {2})/({1}k − {2}) = {3}/{4}. Present age of A')
add('Number Systems',r'if a number is subtracted from the product of @ and @, the result is @\. what is the number','',lambda a,b,c:a*b-c,'Subtract the result from the product: {0} × {1} − {2}')
add('Mensuration',r'what is the area of a triangle with a base of @ cm and a height of @ cm','cm²',lambda b,h:b*h/2,'Triangle area = {0} × {1}/2')
add('Mensuration',r'what is the surface area of a cube with edge length @ cm','cm²',lambda a:6*a*a,'A cube has six square faces. Total area = 6 × {0}²')
add('Probability',r'a bag contains @ red (?:balls|marbles) and @ blue (?:balls|marbles)\. (?:what is|find) the probability of (?:drawing|selecting) a red (?:ball|marble)(?: at random)?','',lambda r,b:r/(r+b),'Probability = {0}/({0} + {1})')
add('Algebra',r'(?:solve for x[: ,]+|if )@x\s*-\s*@\s*=\s*@(?:, find x)?','',lambda a,b,c:(c+b)/a,'Add {1} to both sides, then divide by {0}: ({2} + {1})/{0}')
add('Basic Physics',r'(?:a )?(?:body|object) of mass @ kg (?:moves|is moving) (?:at|with a speed of) @ m/s\. (?:find|what is) its kinetic energy','j',lambda m,v:m*v*v/2,'Kinetic energy = ½ × {0} × {1}²')
add('Algebra',r'(?:solve the equation|solve for x):\s*@x\s*=\s*@','',lambda a,b:b/a,'Divide both sides by {0}: {1}/{0}')
add('Algebra',r'(?:solve the equation|solve for x):\s*x\s*-\s*@\s*=\s*@','',lambda a,b:b+a,'Add {0} to both sides: {1} + {0}')
add('Number Systems',r'(?:what is|find) the remainder when @\^@ is divided by @','',lambda a,b,c:pow(int(a),int(b),int(c)) if all(v.denominator==1 for v in (a,b,c)) and c>0 else None,'Reduce the power modulo the divisor: {0}^{1} mod {2}')
add('Time and Work',r'a tap can fill a tank in @ hours and b in @ hours\. both are opened and after @ hours a is closed\. b takes how more hours','hours',lambda a,b,t:b*(1-t/a-t/b) if 1-t/a-t/b>=0 else None,'The taps fill {2}/{0} + {2}/{1} of the tank. Remaining time for B = {1} × (1 − {2}/{0} − {2}/{1})')
add('Time and Work',r'a can fill a tank in @ min\. b can fill in @ min\. c can empty in @ min\. all 3 together','min',lambda a,b,c:1/(1/a+1/b-1/c) if 1/a+1/b>1/c else None,'Time = 1/(1/{0} + 1/{1} − 1/{2})')
add('Speed, Time and Distance',r'speeds of two trains are in ratio @:@\. they take @ and x minutes respectively to cover same distance\. x =','min',lambda a,b,t:t*a/b,'For equal distances time is inversely proportional to speed: {2} × {0}/{1}')
add('Profit and Loss',r'a shopkeeper offers two successive discounts of @% and @% on a marked price\. if the final selling price is ₹@, what is the marked price','₹',lambda a,b,s:s/((1-a/100)*(1-b/100)) if max(a,b)<100 else None,'Marked price = {2}/[(1 − {0}/100) × (1 − {1}/100)]')
add('Mensuration',r'a rectangle @m\*@m has a path @m wide outside\. area of path','m²',lambda a,b,w:(a+2*w)*(b+2*w)-a*b,'Outer area minus inner area = ({0} + 2 × {2}) × ({1} + 2 × {2}) − {0} × {1}')
add('Speed, Time and Distance',r'a train @m long takes @ seconds to cross a bridge\. if the speed of the train is @ km/h, how long is the bridge','m',lambda l,t,v:v*t*5/18-l if v*t*5/18>=l else None,'Bridge length = {2} × 5/18 × {1} − {0}')
add('Algebra',r'sum of first @ terms of ap @, @, @, @\.\.\. is','',lambda n,a,b,c,d:n*(2*a+(n-1)*(b-a))/2 if n.denominator==1 and n>0 and b-a==c-b==d-c else None,'Arithmetic series sum = {0} × [2 × {1} + ({0} − 1) × ({2} − {1})]/2')
legacy_topics=['Percentage','HCF and LCM','HCF and LCM','Average','Simple Interest','Mensuration','Speed, Time and Distance','Basic Physics','Algebra','Time and Work','Profit and Loss','Ratio and Proportion','Ages','Probability','Compound Interest']
units=['','','','','₹','cm²','km/h','m/s²','','days','%','','years','','₹']
for topic,(pattern,solve),unit in zip(legacy_topics,ORIGINAL,units,strict=True):
    rules.append((topic,re.compile(pattern),unit,solve,None))
hints=[
 ('Compound Interest',r'compound interest|compounded|கூட்டு வட்டி'),('Simple Interest',r'simple interest|தனி ?வட்டி'),
 ('Profit and Loss',r'profit|selling price|cost price|loss percent'),('Probability',r'probability|நிகழ்தகவு'),
 ('HCF and LCM',r'\b(?:hcf|lcm|gcd)\b'),('Ages',r'years old|present age|ratio of .*ages'),
 ('Basic Physics',r'kinetic energy|acceleration|ohm|velocity|newtons?'),
 ('Mensuration',r'\b(?:area|volume|perimeter|circumference) of'),('Time and Work',r'complete .*work|finish .*work|do a work'),
 ('Speed, Time and Distance',r'speed|km/h|kmph|km in .*hours'),('Average',r'\baverage|arithmetic mean'),
 ('Ratio and Proportion',r'\bratio\b|proportion'),('Percentage',r'percent|%|சதவீத'),('Algebra',r'\bfind x\b|solve for x|equation'),
 ('Number Systems',r'\b(?:prime|integer|divisor|remainder|divisible|number is subtracted)\b')]
hints=[(topic,re.compile(pattern)) for topic,pattern in hints]
aliases={'rs.':'₹','rs':'₹','rupees':'₹','%':'%','percent':'%','sq cm':'cm²','cm2':'cm²','cm^2':'cm²','square centimeters':'cm²','kmph':'km/h','km/hr':'km/h','day':'days','year':'years','joules':'j','joule':'j','mins':'min','minutes':'min','minute':'min','hour':'hours','hrs':'hours','sq m':'m²','m2':'m²'}
def quantity(option,unit):
    s=clean(option)
    m=re.fullmatch(r'(₹|rs\.?)?\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:/\d+)?)\s*([a-z%²/0-9^ ]*)',s)
    if not m or (m[1] and m[3]):return None
    u=(m[1] or m[3]).strip()
    if u and aliases.get(u,u)!=unit:return None
    try:return F(m[2])
    except (ValueError,ZeroDivisionError):return None
def evaluate(stem,options,key):
    s=clean(stem).rstrip('?:. ')
    for topic,pattern,formula_unit,solve,template in rules:
        match=pattern.fullmatch(s)
        if not match:continue
        if topic=='HCF and LCM' and 'their' in s and not ('hcf' in s and 'lcm' in s):continue
        try:
            numbers=[F(n) for n in match.groups()]
            result=solve(*numbers)
            if result is None:continue
            value=F(result)
        except (ValueError,ZeroDivisionError,OverflowError):continue
        if topic=='Compound Interest' and len(numbers)==3 and numbers[-1]>100:continue
        values=[quantity(o,formula_unit) for o in options]
        matches=[i for i,v in enumerate(values) if v==value]
        index=matches[0] if len(matches)==1 and None not in values else None
        status='unresolved options' if index is None else 'verified' if index==key else 'incorrect key'
        explanation=template.format(*numbers)+' = '+pretty(value)+(' '+formula_unit if formula_unit else '')+'.' if template else None
        return topic,status,index,explanation,str(value)
    return next(((t,'detected only',None,None,'') for t,h in hints if h.search(s)),None)
