import { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { BrowserProvider, Contract, formatEther, parseEther } from 'ethers';
import { PRESALE_ABI, CONTRACT_ADDRESS, getNetwork, isValidContractAddress } from '@/lib/contract';

interface Web3ContextType {
  account: string | null;
  balance: string;
  chainId: number | null;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  buyTokens: (bnbAmount: string) => Promise<any>;
  contract: Contract | null;
  provider: BrowserProvider | null;
  lastActivity: number;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

// إعدادات الصلاحية
const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 دقيقة
const CHECK_INTERVAL = 60 * 1000; // فحص كل دقيقة

export const Web3Provider = ({ children }: { children: ReactNode }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [balance, setBalance] = useState('0');
  const [chainId, setChainId] = useState<number | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [contract, setContract] = useState<Contract | null>(null);
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const network = getNetwork();
  const isCorrectNetwork = chainId === network.chainId;

  // 🔄 تحديث النشاط عند أي تفاعل
  const updateActivity = () => {
    setLastActivity(Date.now());
  };

  // 🎯 إعداد متتبع النشاط
  useEffect(() => {
    if (!account) return;

    const events = ['click', 'keypress', 'mousemove', 'scroll', 'touchstart'];
    
    const eventHandlers = events.map(event => 
      document.addEventListener(event, updateActivity, { passive: true })
    );

    return () => {
      events.forEach(event => 
        document.removeEventListener(event, updateActivity)
      );
    };
  }, [account]);

  // ⏰ فحص عدم النشاط دورياً
  useEffect(() => {
    if (!account) {
      if (inactivityTimerRef.current) {
        clearInterval(inactivityTimerRef.current);
      }
      return;
    }

    inactivityTimerRef.current = setInterval(() => {
      const timeSinceLastActivity = Date.now() - lastActivity;
      
      if (timeSinceLastActivity > INACTIVITY_LIMIT) {
        console.log('🕒 انتهت الصلاحية بسبب عدم النشاط');
        disconnect();
        alert('انقطع الاتصال بسبب عدم النشاط. يرجى إعادة الاتصال.');
      }
    }, CHECK_INTERVAL);

    return () => {
      if (inactivityTimerRef.current) {
        clearInterval(inactivityTimerRef.current);
      }
    };
  }, [account, lastActivity]);

  const updateBalance = async (address: string, prov: BrowserProvider) => {
    const bal = await prov.getBalance(address);
    setBalance(formatEther(bal));
    updateActivity();
  };

  const connect = async () => {
    updateActivity();

    if (typeof window === 'undefined') {
      alert('يرجى فتح الموقع في المتصفح');
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 100));

    if (!window.ethereum) {
      alert('يرجى تثبيت MetaMask!\n\nالرجاء:\n1. تثبيت إضافة MetaMask\n2. إعادة تحميل الصفحة (F5)\n3. المحاولة مرة أخرى');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    // Check if contract address is valid
    if (!isValidContractAddress(CONTRACT_ADDRESS)) {
      alert('عنوان العقد غير صحيح!\n\nيرجى تحديث ملف .env.local بعنوان عقد صحيح');
      return;
    }

    try {
      const prov = new BrowserProvider(window.ethereum);
      const accounts = await prov.send('eth_requestAccounts', []);
      const net = await prov.getNetwork();
      
      setProvider(prov);
      setAccount(accounts[0]);
      setChainId(Number(net.chainId));
      await updateBalance(accounts[0], prov);

      const signer = await prov.getSigner();
      const contractInstance = new Contract(CONTRACT_ADDRESS, PRESALE_ABI, signer);
      setContract(contractInstance);

      if (Number(net.chainId) !== network.chainId) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${network.chainId.toString(16)}` }],
          });
        } catch (error: any) {
          if (error.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: `0x${network.chainId.toString(16)}`,
                chainName: network.name,
                rpcUrls: [network.rpcUrl],
                blockExplorerUrls: [network.explorer]
              }],
            });
          }
        }
      }

      setLastActivity(Date.now());
    } catch (error) {
      console.error('Connection error:', error);
    }
  };

  const disconnect = async () => {
    try {
      if (inactivityTimerRef.current) {
        clearInterval(inactivityTimerRef.current);
      }

      if (window.ethereum) {
        try {
          await window.ethereum.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }],
          });
          console.log('✅ Permissions revoked');
        } catch (revokeError) {
          console.log('⚠️ Cannot revoke permissions (might be OK):', revokeError);
        }

        if (window.ethereum.disconnect) {
          await window.ethereum.disconnect();
        }
      }
    } catch (error) {
      console.error('Disconnect error:', error);
    } finally {
      setAccount(null);
      setBalance('0');
      setChainId(null);
      setProvider(null);
      setContract(null);
      
      localStorage.setItem('recentlyDisconnected', 'true');
      localStorage.removeItem('walletConnected');
      localStorage.removeItem('connectedAccount');
    }
  };

  const buyTokens = async (bnbAmount: string) => {
    if (!contract) throw new Error('Contract not initialized');
    updateActivity();
    const tx = await contract.buyTokens({ value: parseEther(bnbAmount) });
    return tx;
  };

  // ✅ الإتصال التلقائي عند تحميل الصفحة
  useEffect(() => {
    const autoConnect = async () => {
      if (typeof window === 'undefined' || !window.ethereum) return;

      const recentlyDisconnected = localStorage.getItem('recentlyDisconnected');
      if (recentlyDisconnected) {
        localStorage.removeItem('recentlyDisconnected');
        return;
      }

      try {
        const prov = new BrowserProvider(window.ethereum);
        const accounts = await prov.send('eth_accounts', []);
        
        if (accounts.length > 0) {
          const net = await prov.getNetwork();
          const signer = await prov.getSigner();
          const contractInstance = new Contract(CONTRACT_ADDRESS, PRESALE_ABI, signer);

          setProvider(prov);
          setAccount(accounts[0]);
          setChainId(Number(net.chainId));
          setContract(contractInstance);
          
          const bal = await prov.getBalance(accounts[0]);
          setBalance(formatEther(bal));
          setLastActivity(Date.now());
          
          console.log('✅ Auto-connected to wallet:', accounts[0]);
        }
      } catch (error) {
        console.log('⏹️ No auto-connection available');
      }
    };

    autoConnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      updateActivity();
      if (accounts.length === 0) {
        disconnect();
      } else {
        setAccount(accounts[0]);
        if (provider) updateBalance(accounts[0], provider);
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum?.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [provider]);

  return (
    <Web3Context.Provider value={{ 
      account, 
      balance, 
      chainId, 
      isCorrectNetwork, 
      connect, 
      disconnect, 
      buyTokens, 
      contract,
      provider,
      lastActivity
    }}>
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) throw new Error('useWeb3 must be used within Web3Provider');
  return context;
};