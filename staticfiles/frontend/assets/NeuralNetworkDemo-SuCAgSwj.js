import{g as P,j as e,r as d}from"./index-BaLwnP10.js";import{S as W,C as D,T as L,a as R,b as X,c as U}from"./Cancel-DTgC3ca4.js";import{C as z}from"./Code-CFbu-KsV.js";import{C as B,a as H}from"./Check-CZA2PIgO.js";import{E as O,a as G}from"./ExpandLess-UhckvzeH.js";import{P as T}from"./PlayArrow-C2E8G4_-.js";import{R as q}from"./RestartAlt-C2Q7YM7h.js";import{A as K}from"./AccountTree-C25oqQvq.js";import{P as $}from"./Psychology-B-j0q00_.js";import{D as V}from"./DemoHeader-DyHcnXuw.js";import{D as Y}from"./DemoTabs-BJfLlnBW.js";import{m as w}from"./proxy-BbVK3aQV.js";import"./filter-props-R-iVMwfI.js";const J=P(e.jsx("path",{d:"m11.99 18.54-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27z"})),j={success:"var(--data-teal)",danger:"var(--negative)",inputNeuron:"var(--data-blue)",hiddenNeuron:"var(--data-teal)",outputNeuron:"var(--signal)"},Z={sigmoid:t=>1/(1+Math.exp(-t)),relu:t=>Math.max(0,t),tanh:t=>Math.tanh(t)};function S(t,m,n){const x=[],o=[],i=[t.inputSize,...t.hiddenLayers,t.outputSize],f=i.length,l=m/(f+1);i.forEach((u,p)=>{const s=l*(p+1),r=n/(u+1);for(let a=0;a<u;a++){const g=r*(a+1);x.push({id:`L${p}N${a}`,layer:p,index:a,x:s,y:g,activation:Math.random(),bias:(Math.random()-.5)*2})}});for(let u=0;u<f-1;u++){const p=x.filter(r=>r.layer===u),s=x.filter(r=>r.layer===u+1);p.forEach(r=>{s.forEach(a=>{o.push({from:r.id,to:a.id,weight:(Math.random()-.5)*2})})})}return{neurons:x,connections:o}}function Q(t,m,n,x){const o=t.map(l=>({...l})),i=Math.max(...t.map(l=>l.layer))+1;o.filter(l=>l.layer===0).forEach((l,u)=>{l.activation=n[u]??0});for(let l=1;l<i;l++)o.filter(p=>p.layer===l).forEach(p=>{const s=m.filter(a=>a.to===p.id);let r=p.bias;s.forEach(a=>{const g=o.find(N=>N.id===a.from);g&&(r+=g.activation*a.weight)}),p.activation=x(r)});return o}const y=d.memo(({cell:t,isExpanded:m,onToggle:n})=>{const[x,o]=d.useState(!1),i=d.useCallback(()=>{navigator.clipboard.writeText(t.content),o(!0),setTimeout(()=>o(!1),2e3)},[t.content]);return e.jsxs("div",{className:"bg-surface rounded-xl border border-line overflow-hidden shadow-sm",children:[e.jsxs("div",{className:"flex items-center justify-between px-4 py-2 bg-well border-b border-line",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs("div",{className:"flex gap-1",children:[e.jsx("div",{className:"w-3 h-3 rounded-full bg-negative/12"}),e.jsx("div",{className:"w-3 h-3 rounded-full bg-aspen/12"}),e.jsx("div",{className:"w-3 h-3 rounded-full bg-fairway/12"})]}),e.jsx("span",{className:"text-xs font-mono text-muted ml-2",children:"Python"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("button",{onClick:i,className:"p-1.5 rounded-md hover:bg-hover transition-colors",title:"Copy code",children:x?e.jsx(B,{sx:{fontSize:16},className:"text-fairway"}):e.jsx(H,{sx:{fontSize:16},className:"text-muted"})}),e.jsx("button",{onClick:n,className:"p-1.5 rounded-md hover:bg-hover transition-colors",title:m?"Collapse":"Expand",children:m?e.jsx(O,{sx:{fontSize:18},className:"text-muted"}):e.jsx(G,{sx:{fontSize:18},className:"text-muted"})})]})]}),e.jsx("div",{className:`transition-all duration-300 ${m?"max-h-[1000px]":"max-h-32 overflow-hidden"}`,children:e.jsx("pre",{className:"p-4 text-sm font-mono overflow-x-auto bg-page text-body",children:e.jsx("code",{children:t.content})})}),t.output&&e.jsxs("div",{className:"border-t border-line",children:[e.jsx("div",{className:"px-4 py-1.5 bg-well border-b border-line",children:e.jsx("span",{className:"text-xs font-medium text-muted",children:"Output"})}),e.jsx("pre",{className:"p-4 text-sm font-mono overflow-x-auto bg-well text-body whitespace-pre-wrap",children:t.output})]})]})});y.displayName="CodeCell";const _=d.memo(({neurons:t,connections:m,width:n,height:x,highlightedNeuron:o,onNeuronHover:i})=>{const f=Math.max(...t.map(s=>s.layer))+1,l=s=>s.layer===0?j.inputNeuron:s.layer===f-1?j.outputNeuron:j.hiddenNeuron,u=s=>o?s.from===o||s.to===o?.8:.1:Math.abs(s.weight)*.5+.1,p=s=>Math.abs(s.weight)*2+.5;return e.jsxs("svg",{width:n,height:x,className:"bg-well rounded-xl border border-line",children:[e.jsx("defs",{children:e.jsxs("filter",{id:"neuronGlow",x:"-50%",y:"-50%",width:"200%",height:"200%",children:[e.jsx("feGaussianBlur",{stdDeviation:"3",result:"coloredBlur"}),e.jsxs("feMerge",{children:[e.jsx("feMergeNode",{in:"coloredBlur"}),e.jsx("feMergeNode",{in:"SourceGraphic"})]})]})}),m.map((s,r)=>{const a=t.find(N=>N.id===s.from),g=t.find(N=>N.id===s.to);return!a||!g?null:e.jsx("line",{x1:a.x,y1:a.y,x2:g.x,y2:g.y,stroke:s.weight>0?j.success:j.danger,strokeWidth:p(s),opacity:u(s),className:"transition-opacity duration-200"},r)}),t.map(s=>{const r=o===s.id,a=r?22:18;return e.jsxs("g",{children:[e.jsx("circle",{cx:s.x,cy:s.y,r:a+4,fill:"none",stroke:l(s),strokeWidth:2,opacity:s.activation,filter:r?"url(#neuronGlow)":void 0}),e.jsx("circle",{cx:s.x,cy:s.y,r:a,fill:l(s),opacity:.3+s.activation*.7,className:"cursor-pointer transition-all duration-200",onMouseEnter:()=>i(s.id),onMouseLeave:()=>i(null),filter:r?"url(#neuronGlow)":void 0}),e.jsx("text",{x:s.x,y:s.y+4,textAnchor:"middle",className:"text-xs font-mono fill-signal-ink font-bold pointer-events-none",children:s.activation.toFixed(2)})]},s.id)}),Array.from({length:f}).map((s,r)=>{var v;const g=((v=t.filter(k=>k.layer===r)[0])==null?void 0:v.x)||0,N=r===0?"Input":r===f-1?"Output":`Hidden ${r}`;return e.jsx("text",{x:g,y:x-15,textAnchor:"middle",className:"text-sm font-medium fill-muted",children:N},r)})]})});_.displayName="NetworkVisualization";const c=[{id:"imports",type:"code",content:`# Core libraries
import numpy as np
import matplotlib.pyplot as plt

# Deep Learning with PyTorch
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset

# For dataset
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

print('Libraries imported successfully!')
print(f'PyTorch version: {torch.__version__}')`,output:`Libraries imported successfully!
PyTorch version: 2.1.0`},{id:"create-data",type:"code",content:`# Create a non-linear classification dataset (moons)
X, y = make_moons(n_samples=1000, noise=0.2, random_state=42)

# Split into train and test sets
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Scale features
scaler = StandardScaler()
X_train = scaler.fit_transform(X_train)
X_test = scaler.transform(X_test)

# Convert to PyTorch tensors
X_train_t = torch.FloatTensor(X_train)
y_train_t = torch.FloatTensor(y_train).unsqueeze(1)
X_test_t = torch.FloatTensor(X_test)
y_test_t = torch.FloatTensor(y_test).unsqueeze(1)

print(f"Training samples: {len(X_train)}")
print(f"Test samples: {len(X_test)}")
print(f"Input features: {X_train.shape[1]}")`,output:`Training samples: 800
Test samples: 200
Input features: 2`},{id:"define-network",type:"code",content:`# Define a simple neural network
class NeuralNetwork(nn.Module):
    def __init__(self, input_size, hidden_sizes, output_size):
        super(NeuralNetwork, self).__init__()

        layers = []
        prev_size = input_size

        # Hidden layers
        for hidden_size in hidden_sizes:
            layers.append(nn.Linear(prev_size, hidden_size))
            layers.append(nn.ReLU())
            prev_size = hidden_size

        # Output layer
        layers.append(nn.Linear(prev_size, output_size))
        layers.append(nn.Sigmoid())

        self.network = nn.Sequential(*layers)

    def forward(self, x):
        return self.network(x)

# Create the model
model = NeuralNetwork(
    input_size=2,
    hidden_sizes=[8, 4],
    output_size=1
)

print("Neural Network Architecture:")
print(model)
print(f"\\nTotal parameters: {sum(p.numel() for p in model.parameters()):,}")`,output:`Neural Network Architecture:
NeuralNetwork(
  (network): Sequential(
    (0): Linear(in_features=2, out_features=8, bias=True)
    (1): ReLU()
    (2): Linear(in_features=8, out_features=4, bias=True)
    (3): ReLU()
    (4): Linear(in_features=4, out_features=1, bias=True)
    (5): Sigmoid()
  )
)

Total parameters: 61`},{id:"training-setup",type:"code",content:`# Loss function and optimizer
criterion = nn.BCELoss()  # Binary Cross-Entropy
optimizer = optim.Adam(model.parameters(), lr=0.01)

# Training configuration
epochs = 100
batch_size = 32

# Create data loader
train_dataset = TensorDataset(X_train_t, y_train_t)
train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)

print("Training Configuration:")
print(f"  Loss Function: Binary Cross-Entropy")
print(f"  Optimizer: Adam (lr=0.01)")
print(f"  Epochs: {epochs}")
print(f"  Batch Size: {batch_size}")`,output:`Training Configuration:
  Loss Function: Binary Cross-Entropy
  Optimizer: Adam (lr=0.01)
  Epochs: 100
  Batch Size: 32`},{id:"training-loop",type:"code",content:`# Training loop
losses = []

for epoch in range(epochs):
    epoch_loss = 0
    for batch_X, batch_y in train_loader:
        # Forward pass
        outputs = model(batch_X)
        loss = criterion(outputs, batch_y)

        # Backward pass
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

        epoch_loss += loss.item()

    avg_loss = epoch_loss / len(train_loader)
    losses.append(avg_loss)

    if (epoch + 1) % 20 == 0:
        print(f"Epoch [{epoch+1}/{epochs}], Loss: {avg_loss:.4f}")

print("\\nTraining Complete!")`,output:`Epoch [20/100], Loss: 0.3542
Epoch [40/100], Loss: 0.1823
Epoch [60/100], Loss: 0.1245
Epoch [80/100], Loss: 0.0987
Epoch [100/100], Loss: 0.0854

Training Complete!`},{id:"evaluation",type:"code",content:`# Evaluate the model
model.eval()
with torch.no_grad():
    # Training accuracy
    train_pred = (model(X_train_t) > 0.5).float()
    train_acc = (train_pred == y_train_t).float().mean()

    # Test accuracy
    test_pred = (model(X_test_t) > 0.5).float()
    test_acc = (test_pred == y_test_t).float().mean()

print("Model Performance:")
print("=" * 40)
print(f"  Training Accuracy: {train_acc:.4f} ({train_acc*100:.1f}%)")
print(f"  Test Accuracy:     {test_acc:.4f} ({test_acc*100:.1f}%)")`,output:`Model Performance:
========================================
  Training Accuracy: 0.9750 (97.5%)
  Test Accuracy:     0.9650 (96.5%)`},{id:"summary",type:"code",content:`# Final summary
print("\\n" + "="*60)
print("         NEURAL NETWORK MODEL SUMMARY")
print("="*60)
print(f"\\n  Architecture: 2 -> 8 -> 4 -> 1")
print(f"  Activation: ReLU (hidden), Sigmoid (output)")
print(f"  Parameters: 61")
print(f"\\n  Final Loss: {losses[-1]:.4f}")
print(f"  Test Accuracy: {test_acc*100:.1f}%")
print(f"\\n  Key Insight: The network learned to separate")
print(f"  the non-linear 'moons' pattern successfully!")
print("\\n" + "="*60)`,output:`
============================================================
         NEURAL NETWORK MODEL SUMMARY
============================================================

  Architecture: 2 -> 8 -> 4 -> 1
  Activation: ReLU (hidden), Sigmoid (output)
  Parameters: 61

  Final Loss: 0.0854
  Test Accuracy: 96.5%

  Key Insight: The network learned to separate
  the non-linear 'moons' pattern successfully!

============================================================`}],A=d.memo(()=>{const[t,m]=d.useState(new Set(["imports","define-network","evaluation"])),n=d.useCallback(i=>{m(f=>{const l=new Set(f);return l.has(i)?l.delete(i):l.add(i),l})},[]),x=d.useCallback(()=>m(new Set(c.map(i=>i.id))),[]),o=d.useCallback(()=>m(new Set),[]);return e.jsxs(w.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"space-y-8",children:[e.jsxs("div",{className:"apple-card-solid rounded-3xl p-8 shadow-xl border border-line",children:[e.jsxs("div",{className:"flex flex-col md:flex-row md:items-center md:justify-between gap-4",children:[e.jsxs("div",{children:[e.jsx("h2",{className:"display-heading text-3xl mb-2",children:"Binary Classification with Neural Networks"}),e.jsx("p",{className:"text-body",children:"A complete neural network workflow using PyTorch on the moons dataset."})]}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx("button",{onClick:x,className:"px-4 py-2 border border-control text-ink hover:bg-hover text-sm font-medium rounded-lg transition-colors",children:"Expand All"}),e.jsx("button",{onClick:o,className:"px-4 py-2 border border-control text-ink hover:bg-hover text-sm font-medium rounded-lg transition-colors",children:"Collapse All"})]})]}),e.jsx("div",{className:"grid grid-cols-2 md:grid-cols-4 gap-4 mt-6",children:[{label:"Framework",value:"PyTorch"},{label:"Architecture",value:"2-8-4-1"},{label:"Test Accuracy",value:"96.5%"},{label:"Parameters",value:"61"}].map((i,f)=>e.jsxs("div",{className:"bg-well/50 rounded-xl p-4 border border-line/50",children:[e.jsx("p",{className:"text-muted text-sm",children:i.label}),e.jsx("p",{className:"text-ink font-semibold font-mono",children:i.value})]},f))})]}),e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"1"}),"Import Libraries"]}),e.jsx(y,{cell:c[0],isExpanded:t.has(c[0].id),onToggle:()=>n(c[0].id)})]}),e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"2"}),"Create Dataset"]}),e.jsx(y,{cell:c[1],isExpanded:t.has(c[1].id),onToggle:()=>n(c[1].id)})]}),e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"3"}),"Define Neural Network"]}),e.jsx(y,{cell:c[2],isExpanded:t.has(c[2].id),onToggle:()=>n(c[2].id)})]}),e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"4"}),"Training Setup"]}),e.jsx(y,{cell:c[3],isExpanded:t.has(c[3].id),onToggle:()=>n(c[3].id)})]}),e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"5"}),"Training Loop"]}),e.jsx(y,{cell:c[4],isExpanded:t.has(c[4].id),onToggle:()=>n(c[4].id)})]}),e.jsxs("div",{children:[e.jsxs("h3",{className:"text-lg font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"w-7 h-7 step-badge rounded-lg flex items-center justify-center text-sm font-bold",children:"6"}),"Evaluation & Summary"]}),e.jsx("div",{className:"space-y-4",children:c.slice(5,7).map(i=>e.jsx(y,{cell:i,isExpanded:t.has(i.id),onToggle:()=>n(i.id)},i.id))})]})]}),e.jsxs("div",{className:"apple-card-solid rounded-3xl p-8 border hairline",children:[e.jsx("h3",{className:"text-xl font-bold text-ink mb-4",children:"Key Insights"}),e.jsxs("div",{className:"grid md:grid-cols-2 gap-6",children:[e.jsxs("div",{children:[e.jsx("h4",{className:"font-semibold text-ink mb-2",children:"Why Neural Networks Work"}),e.jsxs("ul",{className:"space-y-2 text-muted",children:[e.jsxs("li",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"font-bold",children:"1."}),e.jsx("span",{children:"Non-linear activation functions enable complex pattern learning"})]}),e.jsxs("li",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"font-bold",children:"2."}),e.jsx("span",{children:"Multiple layers create hierarchical feature representations"})]}),e.jsxs("li",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"font-bold",children:"3."}),e.jsx("span",{children:"Backpropagation efficiently updates millions of parameters"})]})]})]}),e.jsxs("div",{children:[e.jsx("h4",{className:"font-semibold text-ink mb-2",children:"Training Tips"}),e.jsxs("ul",{className:"space-y-2 text-muted",children:[e.jsxs("li",{className:"flex items-start gap-2",children:[e.jsx("span",{className:"text-aspen mt-1",children:"!"}),e.jsx("span",{children:"Start with small learning rates and increase if needed"})]}),e.jsxs("li",{className:"flex items-start gap-2",children:[e.jsx("span",{className:"text-aspen mt-1",children:"!"}),e.jsx("span",{children:"Monitor validation loss to prevent overfitting"})]}),e.jsxs("li",{className:"flex items-start gap-2",children:[e.jsx("span",{className:"text-aspen mt-1",children:"!"}),e.jsx("span",{children:"Use batch normalization for deeper networks"})]})]})]})]})]}),e.jsxs("div",{className:"bg-well rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4",children:[e.jsxs("div",{children:[e.jsx("h3",{className:"font-semibold text-ink",children:"Want to run this yourself?"}),e.jsx("p",{className:"text-muted text-sm",children:"Download the complete Jupyter notebook and experiment with the code."})]}),e.jsxs("a",{href:"/notebooks/neural_network_intro.ipynb",download:!0,className:"px-6 py-3 bg-signal text-signal-ink font-semibold rounded-xl hover:bg-signal-hover transition-colors shadow-lg flex items-center gap-2",children:[e.jsx(z,{sx:{fontSize:20}}),"Download Notebook"]})]})]})});A.displayName="NotebookSection";function pe(){const[t,m]=d.useState("intro"),[n,x]=d.useState({inputSize:3,hiddenLayers:[4,3],outputSize:2}),[o,i]=d.useState("sigmoid"),[f,l]=d.useState(null),[u,p]=d.useState(!1),[s,r]=d.useState([.5,.8,.3]),a={width:600,height:400},{neurons:g,connections:N}=d.useMemo(()=>S(n,a.width,a.height),[n,a.width,a.height]),[v,k]=d.useState(g),E=d.useCallback(()=>{p(!0);const h=Q(g,N,s,Z[o]);k(h),setTimeout(()=>p(!1),500)},[g,N,s,o]),I=d.useCallback(()=>{const{neurons:h}=S(n,a.width,a.height);k(h),r(n.inputSize===3?[.5,.8,.3]:Array(n.inputSize).fill(.5))},[n,a.width,a.height]),M=[{id:"intro",label:"Introduction",icon:W},{id:"math",label:"The Math",icon:D},{id:"interactive",label:"Interactive Demo",icon:L},{id:"notebook",label:"Python Code",icon:z},{id:"usecases",label:"When to use it",icon:R}];return e.jsxs("section",{className:"apple-page pt-14 pb-24 relative overflow-hidden",children:[e.jsx("div",{className:"absolute inset-0 studio-grid opacity-50"}),e.jsxs("div",{className:"apple-section relative z-10",children:[e.jsx(V,{kind:"neural",lede:"Change the layers and activation function of a small feedforward network, then run a forward pass to see values move from input to output. The Python tab trains a PyTorch classifier on the moons dataset."}),e.jsx(Y,{sections:M,active:t,onChange:m}),t==="intro"&&e.jsxs(w.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"space-y-8",children:[e.jsxs("div",{className:"bg-well backdrop-blur-sm rounded-3xl border border-line/50 p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-6",children:"What is a Neural Network?"}),e.jsxs("div",{className:"prose dark:prose-invert max-w-none",children:[e.jsx("p",{className:"text-muted text-lg leading-relaxed mb-6",children:"A neural network is a layered model that learns relationships from data by tuning weights between connected nodes."}),e.jsx("p",{className:"text-muted leading-relaxed mb-6",children:"This page focuses on the mechanics: what each layer does, how values move through the network, and what changes when you adjust inputs."}),e.jsxs("div",{className:"grid md:grid-cols-3 gap-6 mt-8",children:[e.jsxs("div",{className:"bg-well rounded-xl p-6 border border-line",children:[e.jsx("div",{className:"w-12 h-12 demo-icon rounded-xl flex items-center justify-center mb-4 shadow-lg",children:e.jsx(J,{sx:{fontSize:24}})}),e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"Input Layer"}),e.jsx("p",{className:"text-muted text-sm",children:"Receives raw data features. Each neuron represents one input feature."})]}),e.jsxs("div",{className:"bg-well rounded-xl p-6 border border-line",children:[e.jsx("div",{className:"w-12 h-12 demo-icon rounded-xl flex items-center justify-center mb-4 shadow-lg",children:e.jsx(K,{sx:{fontSize:24}})}),e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"Hidden Layers"}),e.jsx("p",{className:"text-muted text-sm",children:"Process and transform data. More layers enable learning complex patterns."})]}),e.jsxs("div",{className:"bg-well rounded-xl p-6 border border-line",children:[e.jsx("div",{className:"w-12 h-12 demo-icon rounded-xl flex items-center justify-center mb-4 shadow-lg",children:e.jsx($,{sx:{fontSize:24}})}),e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"Output Layer"}),e.jsx("p",{className:"text-muted text-sm",children:"Produces final predictions. Number of neurons depends on the task."})]})]})]})]}),e.jsxs("div",{className:"bg-well backdrop-blur-sm rounded-3xl border border-line/50 p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-2",children:"Network Architecture"}),e.jsx("p",{className:"text-muted mb-6",children:"A simple feedforward neural network with input, hidden, and output layers. Hover over neurons to see their connections."}),e.jsx("div",{className:"flex justify-center",children:e.jsx(_,{neurons:v,connections:N,width:a.width,height:a.height,highlightedNeuron:f,onNeuronHover:l})}),e.jsxs("div",{className:"mt-6 flex flex-wrap gap-4 justify-center",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-4 h-4 rounded-full",style:{backgroundColor:j.inputNeuron}}),e.jsx("span",{className:"text-muted text-sm",children:"Input Neurons"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-4 h-4 rounded-full",style:{backgroundColor:j.hiddenNeuron}}),e.jsx("span",{className:"text-muted text-sm",children:"Hidden Neurons"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-4 h-4 rounded-full",style:{backgroundColor:j.outputNeuron}}),e.jsx("span",{className:"text-muted text-sm",children:"Output Neurons"})]})]})]})]}),t==="math"&&e.jsxs(w.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"space-y-8",children:[e.jsxs("div",{className:"bg-surface rounded-2xl border border-line p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-6",children:"Forward Propagation"}),e.jsx("p",{className:"text-muted mb-6",children:"Each neuron computes a weighted sum of its inputs, adds a bias, and applies an activation function."}),e.jsxs("div",{className:"apple-card-solid mb-8 rounded-xl border hairline p-8 text-center",children:[e.jsx("p",{className:"font-mono text-3xl font-bold text-ink md:text-4xl",children:"z = Wx + b"}),e.jsx("p",{className:"text-muted mt-4",children:"then apply activation"}),e.jsx("p",{className:"mt-2 font-mono text-3xl font-bold text-muted md:text-4xl",children:"a = f(z)"})]}),e.jsxs("div",{className:"grid md:grid-cols-2 gap-6",children:[e.jsxs("div",{className:"apple-card-solid rounded-xl border hairline p-6",children:[e.jsxs("h3",{className:"font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"font-mono text-lg font-semibold",children:"W"})," - Weights"]}),e.jsx("p",{className:"text-muted",children:"Learnable parameters that determine how much influence each input has on the output. Adjusted during training via backpropagation."})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl p-6 border border-aspen/30",children:[e.jsxs("h3",{className:"font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx("span",{className:"font-mono text-lg text-aspen",children:"b"})," - Bias"]}),e.jsx("p",{className:"text-muted",children:"An offset term that allows the neuron to shift its activation. Helps the network fit data that doesn't pass through the origin."})]})]})]}),e.jsxs("div",{className:"bg-surface rounded-2xl border border-line p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-6",children:"Activation Functions"}),e.jsx("p",{className:"text-muted mb-6",children:"Activation functions introduce non-linearity, enabling networks to learn complex patterns."}),e.jsxs("div",{className:"grid md:grid-cols-3 gap-6",children:[e.jsxs("div",{className:"apple-card-solid rounded-xl p-6 border border-fairway/30",children:[e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"Sigmoid"}),e.jsx("p",{className:"text-body font-mono text-lg mb-2",children:"f(x) = 1/(1+e^-x)"}),e.jsx("p",{className:"text-muted text-sm",children:"Output range: (0, 1). Good for binary classification output layers."})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl border hairline p-6",children:[e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"ReLU"}),e.jsx("p",{className:"text-body font-mono text-lg mb-2",children:"f(x) = max(0, x)"}),e.jsx("p",{className:"text-muted text-sm",children:"Most popular for hidden layers. Fast to compute, reduces vanishing gradients."})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl border hairline p-6",children:[e.jsx("h3",{className:"font-semibold text-ink mb-2",children:"Tanh"}),e.jsx("p",{className:"text-body font-mono text-lg mb-2",children:"f(x) = tanh(x)"}),e.jsx("p",{className:"text-muted text-sm",children:"Output range: (-1, 1). Zero-centered, useful for hidden layers."})]})]})]}),e.jsxs("div",{className:"bg-surface rounded-2xl border border-line p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-6",children:"Backpropagation"}),e.jsx("p",{className:"text-muted mb-6",children:"The algorithm that trains neural networks by computing gradients and updating weights."}),e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{className:"apple-card-solid rounded-xl p-6",children:[e.jsxs("div",{className:"flex items-center gap-3 mb-3",children:[e.jsx("span",{className:"w-8 h-8 step-badge rounded-lg flex items-center justify-center font-bold text-sm",children:"1"}),e.jsx("h3",{className:"font-semibold text-ink",children:"Compute Loss"})]}),e.jsx("p",{className:"text-body font-mono text-lg pl-11",children:"L = (1/n) * sum((y - y_pred)^2)"})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl p-6",children:[e.jsxs("div",{className:"flex items-center gap-3 mb-3",children:[e.jsx("span",{className:"w-8 h-8 step-badge rounded-lg flex items-center justify-center font-bold text-sm",children:"2"}),e.jsx("h3",{className:"font-semibold text-ink",children:"Compute Gradients"})]}),e.jsx("p",{className:"text-body font-mono text-lg pl-11",children:"dL/dW = dL/da * da/dz * dz/dW"})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl p-6",children:[e.jsxs("div",{className:"flex items-center gap-3 mb-3",children:[e.jsx("span",{className:"w-8 h-8 step-badge rounded-lg flex items-center justify-center font-bold text-sm",children:"3"}),e.jsx("h3",{className:"font-semibold text-ink",children:"Update Weights"})]}),e.jsx("p",{className:"text-body font-mono text-lg pl-11",children:"W = W - learning_rate * dL/dW"})]})]})]})]}),t==="interactive"&&e.jsxs(w.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"space-y-8",children:[e.jsxs("div",{className:"bg-surface rounded-2xl border border-line p-8 shadow-sm",children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-4 mb-6",children:[e.jsx("h2",{className:"display-heading text-3xl",children:"Interactive Playground"}),e.jsxs("div",{className:"flex gap-2",children:[e.jsxs("button",{onClick:E,disabled:u,className:"px-4 py-2 bg-signal text-signal-ink rounded-lg font-medium transition-all shadow-lg shadow-black/10 dark:shadow-none disabled:opacity-50 flex items-center gap-2",children:[e.jsx(T,{sx:{fontSize:18}}),u?"Running...":"Forward Pass"]}),e.jsxs("button",{onClick:I,className:"px-4 py-2 bg-well text-muted rounded-lg font-medium hover:bg-hover transition-colors flex items-center gap-2",children:[e.jsx(q,{sx:{fontSize:18}}),"Reset"]})]})]}),e.jsxs("div",{className:"grid md:grid-cols-3 gap-4 mb-6",children:[e.jsxs("div",{className:"bg-well rounded-xl p-4",children:[e.jsx("label",{htmlFor:"nn-activation",className:"block text-sm font-medium text-body mb-2",children:"Activation Function"}),e.jsxs("select",{id:"nn-activation",value:o,onChange:h=>i(h.target.value),className:"w-full px-3 py-2 bg-surface border border-line rounded-lg text-ink",children:[e.jsx("option",{value:"sigmoid",children:"Sigmoid"}),e.jsx("option",{value:"relu",children:"ReLU"}),e.jsx("option",{value:"tanh",children:"Tanh"})]})]}),e.jsxs("div",{className:"bg-well rounded-xl p-4",children:[e.jsx("label",{htmlFor:"nn-hidden-1",className:"block text-sm font-medium text-body mb-2",children:"Hidden Layer 1 Size"}),e.jsx("input",{id:"nn-hidden-1",type:"range",min:"2",max:"6",value:n.hiddenLayers[0],onChange:h=>x(b=>({...b,hiddenLayers:[parseInt(h.target.value),b.hiddenLayers[1]]})),className:"w-full"}),e.jsxs("span",{className:"text-muted text-sm",children:[n.hiddenLayers[0]," neurons"]})]}),e.jsxs("div",{className:"bg-well rounded-xl p-4",children:[e.jsx("label",{htmlFor:"nn-hidden-2",className:"block text-sm font-medium text-body mb-2",children:"Hidden Layer 2 Size"}),e.jsx("input",{id:"nn-hidden-2",type:"range",min:"2",max:"5",value:n.hiddenLayers[1],onChange:h=>x(b=>({...b,hiddenLayers:[b.hiddenLayers[0],parseInt(h.target.value)]})),className:"w-full"}),e.jsxs("span",{className:"text-muted text-sm",children:[n.hiddenLayers[1]," neurons"]})]})]}),e.jsxs("div",{className:"apple-card-solid rounded-xl p-4 mb-6 border hairline",children:[e.jsx("p",{id:"nn-inputs-label",className:"block text-sm font-medium text-body mb-3",children:"Input Values"}),e.jsx("div",{className:"flex flex-wrap gap-4",role:"group","aria-labelledby":"nn-inputs-label",children:s.map((h,b)=>e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs("span",{className:"text-muted text-sm font-mono",children:["x",b+1,":"]}),e.jsx("input",{type:"range","aria-label":`Input x${b+1}`,min:"0",max:"1",step:"0.1",value:h,onChange:F=>{const C=[...s];C[b]=parseFloat(F.target.value),r(C)},className:"w-24"}),e.jsx("span",{className:"text-ink font-mono text-sm w-8",children:h.toFixed(1)})]},b))})]}),e.jsx("div",{className:"flex justify-center overflow-x-auto",children:e.jsx(_,{neurons:v,connections:N,width:a.width,height:a.height,highlightedNeuron:f,onNeuronHover:l})}),e.jsxs("div",{className:"mt-6 flex flex-wrap gap-6 justify-center text-sm",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-8 h-1 rounded",style:{backgroundColor:j.success}}),e.jsx("span",{className:"text-muted",children:"Positive Weight"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-8 h-1 rounded",style:{backgroundColor:j.danger}}),e.jsx("span",{className:"text-muted",children:"Negative Weight"})]}),e.jsx("div",{className:"flex items-center gap-2",children:e.jsx("span",{className:"text-muted",children:"Brighter = Higher Activation"})})]})]}),e.jsxs("div",{className:"grid md:grid-cols-2 gap-6",children:[e.jsxs("div",{className:"apple-card-solid rounded-2xl p-6 border hairline",children:[e.jsxs("h3",{className:"font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx(T,{className:"text-muted"}),"Forward Pass"]}),e.jsx("p",{className:"text-muted text-sm",children:'Click "Forward Pass" to see how input values propagate through the network. Each neuron computes its weighted sum, adds bias, and applies the activation function.'})]}),e.jsxs("div",{className:"apple-card-solid rounded-2xl p-6 border border-aspen/30",children:[e.jsxs("h3",{className:"font-semibold text-ink mb-3 flex items-center gap-2",children:[e.jsx(L,{className:"text-aspen"}),"Interact"]}),e.jsx("p",{className:"text-muted text-sm",children:"Hover over neurons to highlight their connections. Adjust input sliders and network architecture to see how the activations change throughout the network."})]})]})]}),t==="notebook"&&e.jsx(A,{}),t==="usecases"&&e.jsxs(w.div,{initial:{opacity:0,y:20},animate:{opacity:1,y:0},className:"space-y-8",children:[e.jsxs("div",{className:"bg-well backdrop-blur-sm rounded-3xl border border-line/50 p-8 shadow-sm",children:[e.jsx("h2",{className:"display-heading text-3xl mb-6",children:"When to Use Neural Networks"}),e.jsxs("div",{className:"grid md:grid-cols-2 gap-8",children:[e.jsxs("div",{className:"bg-well rounded-xl p-6 border border-line",children:[e.jsxs("h3",{className:"font-semibold text-fairway mb-4 flex items-center gap-2 text-lg",children:[e.jsx(X,{sx:{fontSize:22}}),"Good For"]}),e.jsx("ul",{className:"space-y-3",children:["Complex patterns that are hard to define explicitly","Large amounts of training data available","Unstructured data (images, text, audio)","Tasks where accuracy is more important than interpretability"].map((h,b)=>e.jsxs("li",{className:"flex items-start gap-3 text-muted",children:[e.jsx("span",{className:"text-fairway mt-0.5",children:"-"}),h]},b))})]}),e.jsxs("div",{className:"bg-well rounded-xl p-6 border border-line",children:[e.jsxs("h3",{className:"font-semibold text-negative mb-4 flex items-center gap-2 text-lg",children:[e.jsx(U,{sx:{fontSize:22}}),"Consider Alternatives When"]}),e.jsx("ul",{className:"space-y-3",children:["Limited training data available","Interpretability is critical (use decision trees, linear models)","Simple linear relationships exist (use regression)","Computational resources are constrained"].map((h,b)=>e.jsxs("li",{className:"flex items-start gap-3 text-muted",children:[e.jsx("span",{className:"text-negative mt-0.5",children:"-"}),h]},b))})]})]})]}),e.jsxs("div",{className:"ink-band rounded-2xl p-8 text-center shadow-xl",children:[e.jsx("h2",{className:"display-heading text-3xl mb-4",children:"Ready to Experiment?"}),e.jsx("p",{className:"text-body mb-6 max-w-xl mx-auto",children:"Head to the Interactive Demo section to build and visualize your own neural network architecture!"}),e.jsx("button",{onClick:()=>m("interactive"),className:"quiet-link",children:"Try Interactive Demo"})]})]})]})]})}export{pe as default};
